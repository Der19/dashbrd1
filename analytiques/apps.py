from django.apps import AppConfig


class AnalytiquesConfig(AppConfig):
    """
    Module "Analytiques" (Ventes & Commandes / Usine) : expose en JSON les
    donnees de la base MADJINDO3 (issues du dashboard BI-LOCAL/Streamlit),
    avec sa propre authentification, independante du reste de l'API.
    """
    default_auto_field = "django.db.models.BigAutoField"
    name = "analytiques"
    verbose_name = "Analytiques (Ventes & Commandes / Usine)"
