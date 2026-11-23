from djoser.serializers import UserCreateSerializer
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.models import User

from django.contrib.auth.password_validation import validate_password
from django.core import exceptions as django_exceptions
from rest_framework import serializers as drf_serializers
from rest_framework.settings import api_settings
from offices.models import Office

User = get_user_model()

#For creating user accounts
class UserCreateSerializer(UserCreateSerializer):


    class Meta(UserCreateSerializer.Meta):
        model = User
        fields = ('id', 'email', 'first_name', 'last_name', 'password', 'position','office', 'acc_lvl', 'is_active', 'is_staff', 'is_superuser' )
        read_only_fields = ('is_superuser',)


    # Admin update user: Overriding the password validation to avoid attribute error when the password is empty
    def validate(self, attrs):
        user = User(**attrs)
        password = attrs.get("password")

        if password is not None:
            try:
                validate_password(password, user)
            except django_exceptions.ValidationError as e:
                serializer_error = drf_serializers.as_serializer_error(e)
                raise drf_serializers.ValidationError(
                    {"password": serializer_error[api_settings.NON_FIELD_ERRORS_KEY]}
                )

        return attrs


class PublicSignupSerializer(serializers.Serializer):
    email = serializers.EmailField()
    first_name = serializers.CharField(max_length=255)
    last_name = serializers.CharField(max_length=255)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    position = serializers.CharField(max_length=255)
    office = serializers.PrimaryKeyRelatedField(queryset=Office.objects.all())

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def validate(self, attrs):
        user = User(
            email=attrs['email'],
            first_name=attrs['first_name'],
            last_name=attrs['last_name'],
            position=attrs['position'],
            office=attrs['office'],
        )
        try:
            validate_password(attrs['password'], user)
        except django_exceptions.ValidationError as error:
            raise drf_serializers.ValidationError(
                {'password': drf_serializers.as_serializer_error(error)[api_settings.NON_FIELD_ERRORS_KEY]}
            ) from error
        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password')
        return User.objects.create_user(
            password=password,
            acc_lvl=3,
            is_staff=False,
            is_active=True,
            **validated_data,
        )