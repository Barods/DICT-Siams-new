from rest_framework import serializers

from .models import Asset, AssetRequest, InventoryItem, MaintenanceOrder


class InventoryItemSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='code', read_only=True)
    pk = serializers.IntegerField(read_only=True)
    hasSizeVariations = serializers.BooleanField(source='has_size_variations', required=False)

    class Meta:
        model = InventoryItem
        fields = [
            'id', 'pk', 'name', 'image', 'url', 'location', 'quantity',
            'remark', 'hasSizeVariations',
        ]


class AssetSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='code', read_only=True)
    pk = serializers.IntegerField(read_only=True)
    cost = serializers.FloatField()

    class Meta:
        model = Asset
        fields = ['id', 'pk', 'name', 'image', 'category', 'condition', 'custodian', 'cost', 'status']


class AssetRequestSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='code', read_only=True)
    pk = serializers.IntegerField(read_only=True)
    assetName = serializers.CharField(source='item.name', read_only=True)
    assetId = serializers.CharField(source='item.code', read_only=True)
    remark = serializers.CharField(source='item.remark', read_only=True)

    class Meta:
        model = AssetRequest
        fields = [
            'id', 'pk', 'item', 'type', 'status', 'assetName', 'assetId',
            'remark', 'description', 'requester', 'division',
        ]


class MaintenanceOrderSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='code', read_only=True)
    pk = serializers.IntegerField(read_only=True)
    assetName = serializers.CharField(source='item.name', read_only=True)
    assetId = serializers.CharField(source='item.code', read_only=True)
    reportedBy = serializers.CharField(source='reported_by')
    assignedTo = serializers.CharField(source='assigned_to', required=False)
    scheduledDate = serializers.DateField(source='scheduled_date', required=False, allow_null=True)

    class Meta:
        model = MaintenanceOrder
        fields = [
            'id', 'pk', 'item', 'assetName', 'assetId', 'issue', 'priority',
            'status', 'reportedBy', 'assignedTo', 'scheduledDate',
        ]
