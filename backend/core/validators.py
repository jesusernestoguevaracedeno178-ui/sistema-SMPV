import re
from django.core.exceptions import ValidationError
from django.contrib.auth.password_validation import get_default_password_validators
from django.utils.translation import gettext as _


class StrongPasswordValidator:
    """
    Validates that passwords meet strength requirements:
    - Minimum 8 characters
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one digit
    - At least one special character
    - Not a commonly used password
    """

    def validate(self, password, user=None):
        if len(password) < 8:
            raise ValidationError(
                _('Password must be at least 8 characters long.'),
                code='password_too_short',
            )

        if not re.search(r'[A-Z]', password):
            raise ValidationError(
                _('Password must contain at least one uppercase letter.'),
                code='password_no_uppercase',
            )

        if not re.search(r'[a-z]', password):
            raise ValidationError(
                _('Password must contain at least one lowercase letter.'),
                code='password_no_lowercase',
            )

        if not re.search(r'\d', password):
            raise ValidationError(
                _('Password must contain at least one digit.'),
                code='password_no_digit',
            )

        if not re.search(r'[!@#$%^&*()_+\-=\[\]{};:\'",.<>?/\\|`~]', password):
            raise ValidationError(
                _('Password must contain at least one special character.'),
                code='password_no_special_char',
            )

        # Check against common passwords
        validators = get_default_password_validators()
        for validator in validators:
            if 'CommonPasswordValidator' in validator.__class__.__name__:
                validator.validate(password, user)
                break

    def get_help_text(self):
        return _(
            'Your password must be at least 8 characters long and contain '
            'at least one uppercase letter, one lowercase letter, one digit, '
            'and one special character.'
        )
