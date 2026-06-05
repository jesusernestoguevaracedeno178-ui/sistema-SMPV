"""
Management command: toma un vehiculo existente y crea datos para disparar
TODAS las alarmas/alertas del sistema.

Alarmas que se disparan:
  1. AlertaPreventiva (mantenimiento, revision, cambio_pieza)
  2. Averia (baja, media, alta, critica) + distintos estados
  3. AlertaPreventiva de consumo (auto-generada via signal al crear RegistroDiario)
  4. Notificaciones (auto-generadas via signals)
  5. Cadena completa: Alerta, Informe, Solicitud, Aprobacion
"""

from datetime import date, timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    Aprobacion,
    Averia,
    InformeMantenimiento,
    LimiteVehiculo,
    Pieza,
    RegistroDiario,
    SolicitudExtraccion,
    SolicitudExtraccionPieza,
    Vehiculo,
)


class Command(BaseCommand):
    help = "Dispara todas las alarmas/alertas para un vehiculo existente."

    def add_arguments(self, parser):
        parser.add_argument(
            '--vehiculo-id',
            type=int,
            default=76,
            help='ID del vehiculo (default: 76 = SEED-0006)',
        )
        parser.add_argument(
            '--force',
            action='store_true',
            help='Confirmar que queres disparar todo',
        )

    def handle(self, *args, **options):
        vehiculo_id = options['vehiculo_id']
        force = options['force']

        if not force:
            self.stdout.write(
                self.style.WARNING(
                    '[!] Esto va a crear datos de prueba. Usa --force para confirmar.'
                )
            )
            return

        try:
            vehiculo = Vehiculo.objects.get(pk=vehiculo_id)
        except Vehiculo.DoesNotExist:
            raise CommandError('Vehiculo con id=%s no existe.' % vehiculo_id)

        operador = vehiculo.operador
        tecnico = Usuario.objects.filter(rol='tecnico').first()
        director = Usuario.objects.filter(rol='director').first()
        economico = Usuario.objects.filter(rol='economico').first()

        if not all([tecnico, director, economico]):
            raise CommandError(
                'Faltan usuarios: asegurate de tener usuarios tecnico, director y economico.'
            )

        self.stdout.write('Vehiculo: %s (%s)' % (vehiculo.matricula, vehiculo.modelo))
        self.stdout.write('Operador: %s' % operador.username)
        self.stdout.write('')

        created = {}

        # ================================================================
        # 1. ALERTA PREVENTIVA - todos los tipos
        # ================================================================
        now = timezone.now()
        next_week = now + timedelta(days=7)

        alerta_manto, _ = AlertaPreventiva.objects.get_or_create(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            estado=AlertaPreventiva.Estado.PENDIENTE,
            defaults={
                'fecha_programada': next_week,
                'detalle': 'Mantenimiento preventivo: cambio de aceite y filtros',
            },
        )
        created['alerta_mantenimiento'] = alerta_manto.pk

        alerta_revision, _ = AlertaPreventiva.objects.get_or_create(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            estado=AlertaPreventiva.Estado.PENDIENTE,
            defaults={
                'fecha_programada': next_week,
                'detalle': 'Revision general de frenos y suspension',
            },
        )
        created['alerta_revision'] = alerta_revision.pk

        alerta_pieza, _ = AlertaPreventiva.objects.get_or_create(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.CAMBIO_PIEZA,
            estado=AlertaPreventiva.Estado.PENDIENTE,
            defaults={
                'fecha_programada': next_week,
                'detalle': 'Cambio de pastillas de freno y correa de distribucion',
            },
        )
        created['alerta_cambio_pieza'] = alerta_pieza.pk

        self.stdout.write(self.style.SUCCESS(
            '[OK] 3 Alertas Preventivas creadas: mantenimiento (%s), revision (%s), cambio_pieza (%s)'
            % (alerta_manto.pk, alerta_revision.pk, alerta_pieza.pk)
        ))

        # ================================================================
        # 2. ALERTA DE CONSUMO - bajar limites + crear registro que exceda
        # ================================================================
        limite, _ = LimiteVehiculo.objects.get_or_create(vehiculo=vehiculo)
        original_limite_combustible = limite.max_combustible_mensual
        original_limite_km = limite.max_kilometraje_mensual

        # Setear limites muy bajos para que cualquier registro dispare la alerta
        limite.max_combustible_mensual = 5.0   # 5L mensual
        limite.max_kilometraje_mensual = 10.0  # 10km mensual
        limite.save()

        ultimo_registro = RegistroDiario.objects.filter(
            vehiculo=vehiculo
        ).order_by('-fecha').first()

        if ultimo_registro:
            ultimo_km = ultimo_registro.km_lectura
        else:
            ultimo_km = vehiculo.kilometraje_actual

        # Crear un RegistroDiario en el mes actual que exceda los limites
        registro_consumo = RegistroDiario.objects.create(
            vehiculo=vehiculo,
            fecha=date.today(),
            km_lectura=ultimo_km + 200,   # 200km -> excede limite de 10km
            litros_combustible=50.0,      # 50L -> excede limite de 5L
            created_by=operador,
        )
        created['registro_consumo'] = registro_consumo.pk

        # La senial check_consumo_limites se dispara automaticamente
        self.stdout.write(self.style.SUCCESS(
            '[OK] Registro excesivo creado (pk=%s) - dispara alarma de consumo via signal'
            % registro_consumo.pk
        ))

        # Verificar si se creo la alerta de consumo
        alerta_consumo = AlertaPreventiva.objects.filter(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        ).order_by('-created_at').first()

        if alerta_consumo:
            created['alerta_consumo'] = alerta_consumo.pk
            self.stdout.write(self.style.SUCCESS(
                '[OK] Alerta de consumo auto-generada (pk=%s): %s'
                % (alerta_consumo.pk, alerta_consumo.detalle)
            ))
        else:
            self.stdout.write(self.style.WARNING(
                '[!] No se genero alerta de consumo automaticamente. Puede que ya existiera una para este mes.'
            ))

        # Restaurar limites originales
        limite.max_combustible_mensual = original_limite_combustible
        limite.max_kilometraje_mensual = original_limite_km
        limite.save()

        # ================================================================
        # 3. AVERIAS - todos los niveles de urgencia
        # ================================================================
        averias_data = [
            {'nivel': Averia.NivelUrgencia.BAJA, 'estado': Averia.Estado.REPORTADA,
             'desc': 'Luz de tablero parpadea intermitentemente'},
            {'nivel': Averia.NivelUrgencia.MEDIA, 'estado': Averia.Estado.EN_PROCESO,
             'desc': 'Aire acondicionador no enfria correctamente'},
            {'nivel': Averia.NivelUrgencia.ALTA, 'estado': Averia.Estado.REPORTADA,
             'desc': 'Perdida de liquido de frenos'},
            {'nivel': Averia.NivelUrgencia.CRITICA, 'estado': Averia.Estado.REPORTADA,
             'desc': 'Motor hace ruido metalico - RIESGO DE INCENDIO'},
            {'nivel': Averia.NivelUrgencia.CRITICA, 'estado': Averia.Estado.RESUELTA,
             'desc': 'Fallo en sistema electrico (ya resuelto)'},
        ]

        created['averias'] = []
        for ad in averias_data:
            averia, _ = Averia.objects.get_or_create(
                vehiculo=vehiculo,
                nivel_urgencia=ad['nivel'],
                estado=ad['estado'],
                descripcion=ad['desc'],
                defaults={
                    'creado_por': operador,
                },
            )
            created['averias'].append(averia.pk)

        self.stdout.write(self.style.SUCCESS(
            '[OK] 5 Averias creadas: baja, media, alta, critica(activa), critica(resuelta)'
        ))

        # ================================================================
        # 4. CADENA COMPLETA: Alerta, Informe, Solicitud, Aprobacion
        # ================================================================
        alerta_para_informe = AlertaPreventiva.objects.filter(
            vehiculo=vehiculo,
            estado=AlertaPreventiva.Estado.PENDIENTE,
        ).exclude(
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        ).first()

        if alerta_para_informe:
            # Crear InformeMantenimiento
            informe = InformeMantenimiento.objects.create(
                alerta_preventiva=alerta_para_informe,
                tecnico=tecnico,
                created_by=director,
                estado=InformeMantenimiento.Estado.EN_CURSO,
                observaciones='Realizando mantenimiento programado',
                fecha_mantenimiento=date.today(),
            )

            alerta_para_informe.estado = AlertaPreventiva.Estado.EN_CURSO
            alerta_para_informe.save(update_fields=['estado'])

            created['informe'] = informe.pk
            self.stdout.write(self.style.SUCCESS(
                '[OK] Informe de mantenimiento creado (pk=%s)' % informe.pk
            ))

            # Asegurarse de que exista una Pieza para la solicitud
            pieza, _ = Pieza.objects.get_or_create(
                codigo='FRENO-PAST-001',
                defaults={
                    'economico': economico,
                    'cantidad_disponible': 50,
                    'descripcion': 'Pastillas de freno estandar',
                },
            )

            # Crear SolicitudExtraccion
            solicitud = SolicitudExtraccion.objects.create(
                informe_mantenimiento=informe,
                estado=SolicitudExtraccion.Estado.PENDIENTE,
            )
            created['solicitud'] = solicitud.pk

            SolicitudExtraccionPieza.objects.create(
                solicitud_extraccion=solicitud,
                pieza=pieza,
                cantidad_solicitada=4,
            )
            self.stdout.write(self.style.SUCCESS(
                '[OK] Solicitud de extraccion creada (pk=%s) con 1 pieza' % solicitud.pk
            ))

            # Aprobacion por el director
            aprobacion = Aprobacion.objects.create(
                solicitud=solicitud,
                director=director,
                decision=Aprobacion.Decision.APROBADA,
                observaciones='Aprobado - urgente',
            )

            solicitud.estado = SolicitudExtraccion.Estado.APROBADA
            solicitud.save(update_fields=['estado'])

            created['aprobacion'] = aprobacion.pk
            self.stdout.write(self.style.SUCCESS(
                '[OK] Aprobacion creada (pk=%s) por %s' % (aprobacion.pk, director.username)
            ))

        else:
            self.stdout.write(self.style.WARNING(
                '[!] No se encontro alerta pendiente para crear informe. '
                'Se salta la cadena Informe, Solicitud, Aprobacion.'
            ))

        # ================================================================
        # 5. RESUMEN FINAL
        # ================================================================
        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS('=' * 60))
        self.stdout.write(self.style.SUCCESS(
            'TODAS LAS ALARMAS DISPARADAS para %s' % vehiculo.matricula
        ))
        self.stdout.write(self.style.SUCCESS('=' * 60))
        self.stdout.write('')
        self.stdout.write('  Alertas Preventivas:')
        self.stdout.write('    - Mantenimiento  -> pk=%s' % created.get('alerta_mantenimiento', 'N/A'))
        self.stdout.write('    - Revision       -> pk=%s' % created.get('alerta_revision', 'N/A'))
        self.stdout.write('    - Cambio Pieza   -> pk=%s' % created.get('alerta_cambio_pieza', 'N/A'))
        self.stdout.write('    - Consumo(signal)-> pk=%s' % created.get('alerta_consumo', 'N/A'))
        self.stdout.write('  Averias:')
        self.stdout.write('    - Baja, Media, Alta, Critica, Critica(resuelta)')
        self.stdout.write('    - IDs: %s' % created.get('averias', []))
        self.stdout.write('  Cadena completa:')
        self.stdout.write('    - Informe        -> pk=%s' % created.get('informe', 'N/A'))
        self.stdout.write('    - Solicitud      -> pk=%s' % created.get('solicitud', 'N/A'))
        self.stdout.write('    - Aprobacion     -> pk=%s' % created.get('aprobacion', 'N/A'))
        self.stdout.write('')
        self.stdout.write('  Notificaciones auto-generadas por signals:')
        self.stdout.write('    - Al crear AlertaPreventiva -> notifica al operador')
        self.stdout.write('    - Al crear Averia          -> notifica al operador')
        self.stdout.write('    - Al crear Solicitud       -> notifica a directores')
        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS('Listo - todas las alarmas encendidas'))
