import uuid

from django.db import models
from django.utils import timezone


def make_code(prefix):
    return f'{prefix}-{timezone.now():%Y}-{uuid.uuid4().hex[:8].upper()}'


def make_item_code():
    return make_code('DICT')


def make_asset_code():
    return make_code('ASSET')


def make_request_code():
    return make_code('REQ')


def make_maintenance_code():
    return make_code('MNT')


class InventoryItem(models.Model):
    REMARK_CHOICES = [
        ('Under Repair', 'Under Repair'),
        ('Maintenance', 'Maintenance'),
        ('Working', 'Working'),
    ]

    code = models.CharField(max_length=32, unique=True, default=make_item_code)
    name = models.CharField(max_length=150)
    image = models.URLField(max_length=500, blank=True)
    url = models.URLField(max_length=500, blank=True)
    location = models.CharField(max_length=200, blank=True)
    quantity = models.PositiveIntegerField(default=0)
    remark = models.CharField(max_length=20, choices=REMARK_CHOICES, default='Working')
    has_size_variations = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f'{self.code} - {self.name}'


class Asset(models.Model):
    CATEGORY_CHOICES = [
        ('Desktop PC', 'Desktop PC'),
        ('Networking', 'Networking'),
        ('Laptop', 'Laptop'),
        ('Projector', 'Projector'),
    ]
    CONDITION_CHOICES = [
        ('Excellent', 'Excellent'),
        ('Good', 'Good'),
        ('Fair', 'Fair'),
        ('Poor', 'Poor'),
    ]
    STATUS_CHOICES = [
        ('Active', 'Active'),
        ('Maintenance', 'Maintenance'),
        ('Disposed', 'Disposed'),
    ]

    code = models.CharField(max_length=32, unique=True, default=make_asset_code)
    name = models.CharField(max_length=150)
    image = models.URLField(max_length=500, blank=True)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES)
    condition = models.CharField(max_length=20, choices=CONDITION_CHOICES, default='Good')
    custodian = models.CharField(max_length=150, blank=True, default='Unassigned')
    cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Active')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f'{self.code} - {self.name}'


class AssetRequest(models.Model):
    TYPE_CHOICES = [
        ('Issuance', 'Issuance'),
        ('Return', 'Return'),
        ('Transfer', 'Transfer'),
    ]
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Under Review', 'Under Review'),
        ('Approved', 'Approved'),
        ('Completed', 'Completed'),
        ('Rejected', 'Rejected'),
    ]

    code = models.CharField(max_length=32, unique=True, default=make_request_code)
    item = models.ForeignKey(InventoryItem, on_delete=models.PROTECT, related_name='asset_requests')
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    description = models.TextField()
    requester = models.CharField(max_length=150)
    division = models.CharField(max_length=150)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f'{self.code} - {self.type}'


class MaintenanceOrder(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Scheduled', 'Scheduled'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
        ('On Hold', 'On Hold'),
    ]
    PRIORITY_CHOICES = [
        ('Low', 'Low'),
        ('Medium', 'Medium'),
        ('High', 'High'),
        ('Urgent', 'Urgent'),
    ]

    code = models.CharField(max_length=32, unique=True, default=make_maintenance_code)
    item = models.ForeignKey(InventoryItem, on_delete=models.PROTECT, related_name='maintenance_orders')
    issue = models.TextField()
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='Medium')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')
    reported_by = models.CharField(max_length=150)
    assigned_to = models.CharField(max_length=150, blank=True, default='Unassigned')
    scheduled_date = models.DateField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at', '-id']

    def __str__(self):
        return f'{self.code} - {self.item.name}'
