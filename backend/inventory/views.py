from django.db.models.deletion import ProtectedError
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Asset, AssetRequest, InventoryItem, MaintenanceOrder
from .serializers import (
    AssetRequestSerializer,
    AssetSerializer,
    InventoryItemSerializer,
    MaintenanceOrderSerializer,
)


class ProtectedDeleteViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {'detail': 'This record is referenced by requests or maintenance orders and cannot be deleted.'},
                status=status.HTTP_409_CONFLICT,
            )


class InventoryItemViewSet(ProtectedDeleteViewSet):
    queryset = InventoryItem.objects.all()
    serializer_class = InventoryItemSerializer


class AssetViewSet(viewsets.ModelViewSet):
    queryset = Asset.objects.all()
    serializer_class = AssetSerializer
    permission_classes = [IsAuthenticated]


class AssetRequestViewSet(viewsets.ModelViewSet):
    queryset = AssetRequest.objects.select_related('item').all()
    serializer_class = AssetRequestSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'patch', 'head', 'options']


class MaintenanceOrderViewSet(viewsets.ModelViewSet):
    queryset = MaintenanceOrder.objects.select_related('item').all()
    serializer_class = MaintenanceOrderSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'patch', 'head', 'options']
