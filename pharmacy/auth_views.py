from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

class LoginView(ObtainAuthToken):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        token = Token.objects.get(key=response.data['token'])
        user = token.user
        if user.groups.filter(name='Pharmacy Staff').exists():
            role = 'Pharmacy Staff'
        elif user.is_superuser or user.groups.filter(name='Administrator').exists():
            role = 'Administrator'
        else:
            token.delete()
            return Response(
                {'error': 'Your account has no assigned pharmacy role.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return Response({
            'token': token.key,
            'username': user.username,
            'role': role
        })
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        request.user.auth_token.delete()
        return Response({'message': 'Logged out successfully.'})
class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        user = request.user
        if user.is_superuser or user.groups.filter(name='Administrator').exists():
            role = 'Administrator'
        elif user.groups.filter(name='Pharmacy Staff').exists():
            role = 'Pharmacy Staff'
        else:
            role = 'Unassigned'
        return Response({
            'username': user.username,
            'role': role
        })
