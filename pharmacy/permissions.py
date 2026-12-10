from rest_framework.permissions import BasePermission, SAFE_METHODS
def is_administrator(user):
    return (
        user.is_authenticated
        and (
            user.is_superuser
            or user.groups.filter(name='Administrator').exists()
        )
    )
def is_pharmacy_staff(user):
    return (
        user.is_authenticated
        and user.groups.filter(name='Pharmacy Staff').exists()
    )
class IsAdminOrStaffReadOnly(BasePermission):
    """
    Both roles can view.
    Only administrators can create, edit or delete.
    """
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        if is_administrator(user):
            return True
        if is_pharmacy_staff(user) and request.method in SAFE_METHODS:
            return True
        return False
class IsAdminOrStaff(BasePermission):
    """
    Both administrators and pharmacy staff can use this feature.
    """

    def has_permission(self, request, view):
        return (
            is_administrator(request.user)
            or is_pharmacy_staff(request.user)
        )
class IsAdminOrCanReceiveStock(BasePermission):
    """
    Both roles can view stock receipts.
    Administrators can manage them.
    Staff can record stock only when explicitly granted
    the add_stockreceipt permission.
    """
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return is_administrator(user) or is_pharmacy_staff(user)
        if is_administrator(user):
            return True
        if (
            is_pharmacy_staff(user)
            and request.method == 'POST'
            and user.has_perm('pharmacy.add_stockreceipt')
        ):
            return True
        return False
class IsAdminOrStaffForSales(BasePermission):
    """
    Both roles can view and create sales.
    Only administrators can edit or delete sales.
    """
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        if is_administrator(user):
            return True
        if is_pharmacy_staff(user):
            return request.method in SAFE_METHODS or request.method == 'POST'
        return False