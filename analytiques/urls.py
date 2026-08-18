from django.urls import path

from . import views

app_name = "analytiques"

urlpatterns = [
    path("auth/login/", views.login, name="login"),

    path("ventes/distribution/", views.ventes_distribution, name="ventes-distribution"),
    path("ventes/clients/", views.ventes_clients, name="ventes-clients"),
    path("ventes/appels/", views.ventes_appels, name="ventes-appels"),
    path("ventes/commandes-agent/", views.ventes_commandes_agent, name="ventes-commandes-agent"),
    path("ventes/affectations/", views.ventes_affectations, name="ventes-affectations"),

    path("usine/chargement/", views.usine_chargement, name="usine-chargement"),
    path("usine/retour/", views.usine_retour, name="usine-retour"),
    path("usine/production/", views.usine_production, name="usine-production"),
    path("usine/mouvements/", views.usine_mouvements, name="usine-mouvements"),
    path("usine/fournitures/", views.usine_fournitures, name="usine-fournitures"),
    path("usine/vehicules/", views.usine_vehicules, name="usine-vehicules"),
]
