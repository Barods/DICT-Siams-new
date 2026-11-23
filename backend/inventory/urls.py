from rest_framework.routers import DefaultRouter

from .views import (
    AssetRequestViewSet,
    AssetViewSet,
    InventoryItemViewSet,
    MaintenanceOrderViewSet,
)

router = DefaultRouter()
router.register('items', InventoryItemViewSet, basename='inventory-item')
router.register('assets', AssetViewSet, basename='asset')
router.register('requests', AssetRequestViewSet, basename='asset-request')
router.register('maintenance', MaintenanceOrderViewSet, basename='maintenance-order')

urlpatterns = router.urls
