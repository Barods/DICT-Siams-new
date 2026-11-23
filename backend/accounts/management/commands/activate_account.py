from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = 'Activate an existing SIAMS account by email without changing its password or role.'

    def add_arguments(self, parser):
        parser.add_argument('email', help='Email address of the account to activate')

    def handle(self, *args, **options):
        email = options['email'].strip()
        if not email:
            raise CommandError('An email address is required.')

        User = get_user_model()
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist as error:
            raise CommandError(f'No SIAMS account exists for {email}. No account was created.') from error

        if not user.is_active:
            user.is_active = True
            user.save(update_fields=['is_active'])
            self.stdout.write(self.style.SUCCESS(f'Activated SIAMS account for {user.email}.'))
        else:
            self.stdout.write(self.style.SUCCESS(f'SIAMS account for {user.email} is already active.'))
