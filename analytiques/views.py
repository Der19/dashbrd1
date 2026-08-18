"""
Vues du module Analytiques (Ventes & Commandes / Usine).

Chaque endpoint de donnees reexecute exactement la requete SQL deja
utilisee par les pages Streamlit correspondantes (BI-LOCAL/pages_ismael_powerbi.py).
Aucune nouvelle regle metier : on expose en JSON ce qui existe deja.

Les requetes sur `commentaires` et `mouvement` sont bornees aux 13 derniers
mois : ces tables depassent respectivement 650 000 et 35 000 lignes, et le
dashboard n'agrege de toute facon que les 12 derniers mois glissants
(voir groupByMonth cote frontend) - sans cette borne, la requete depasse
20s et le frontend abandonne (timeout).
"""
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .authentication import AnalyticsJWTAuthentication
from .db import BiDatabase
from .security import authenticate, create_access_token


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def login(request):
    email = request.data.get("email")
    password = request.data.get("password")
    if not email or not password:
        return Response({"detail": "email et password requis."}, status=status.HTTP_400_BAD_REQUEST)

    user = authenticate(email, password)
    if not user:
        return Response({"detail": "Identifiants incorrects."}, status=status.HTTP_401_UNAUTHORIZED)
    if user.get("actif") in (0, "0", False):
        return Response({"detail": "Compte desactive."}, status=status.HTTP_403_FORBIDDEN)

    token = create_access_token(user)
    return Response({
        "token": token,
        "user": {
            "id": user["id_user"],
            "email": user["username"],
            "nom": user.get("nom"),
            "prenom": user.get("prenom"),
            "role": user.get("role", "commercial"),
        },
    })


def _data_view(query):
    """Fabrique une vue GET protegee qui rejoue `query` sur MADJINDO3."""

    @api_view(["GET"])
    @authentication_classes([AnalyticsJWTAuthentication])
    @permission_classes([IsAuthenticated])
    def view(request):
        with BiDatabase() as db:
            rows = db.fetch_query(query)
        return Response(rows or [])

    return view


# ─────────────────────────────────────────────────────────────
# Ventes & Commandes
# ─────────────────────────────────────────────────────────────

ventes_distribution = _data_view(
    """
    SELECT fd.id            AS id_fiche,
           fd.date,
           fd.archive,
           fd.quantitelivre,
           fd.utilisateur   AS id_agent,
           dd.quantite,
           dd.prix,
           (dd.quantite * dd.prix) AS montant,
           b.boutique        AS nom_boutique,
           b.code            AS code_boutique,
           c.categorie       AS nom_produit,
           CONCAT(u.prenom, ' ', u.nom) AS agent_nom
    FROM   fiche_distribution   fd
    JOIN   details_distribution dd ON dd.fiche_distribution = fd.id
    LEFT JOIN boutique          b  ON fd.boutique    = b.id
    LEFT JOIN categorie         c  ON dd.categorie   = c.id
    LEFT JOIN utilisateur       u  ON fd.utilisateur = u.id
    """
)

ventes_clients = _data_view(
    """
    SELECT
        b.id                                         AS id_client,
        b.boutique                                   AS nom_boutique,
        COALESCE(vi.nom, 'Non renseignee')           AS zone,
        CASE
            WHEN ed.id_etat IS NULL        THEN NULL
            WHEN ed.nbr_Jour <= 90         THEN 'Chaud'
            WHEN ed.nbr_Jour <= 365        THEN 'Tiede'
            ELSE 'Froid'
        END                                          AS couleur,
        COALESCE(ed.Potentiel, 0)                    AS potentiel,
        COALESCE(vt.nb_commandes, 0)                 AS nb_commandes,
        ac.date                                      AS date_affectation,
        TRIM(CONCAT(COALESCE(u.prenom,''), ' ',
                    COALESCE(u.nom,'')))             AS commercial
    FROM boutique b
    LEFT JOIN ville                  vi ON vi.id = b.ville
    LEFT JOIN affectation_commercial ac ON ac.boutique = b.id
    LEFT JOIN utilisateur            u  ON u.id  = ac.utilisateur
    LEFT JOIN Etat_Distribution      ed ON ed.id_b = b.id
    LEFT JOIN (
        SELECT boutique, COUNT(*) AS nb_commandes
        FROM commande_boutique WHERE etat = 1
        GROUP BY boutique
    ) vt ON vt.boutique = b.id
    WHERE b.archive = 0 OR b.archive IS NULL
    """
)

ventes_appels = _data_view(
    """
    SELECT
        c.id                                                  AS id_appel,
        c.date,
        c.libelle,
        c.boutique                                            AS id_boutique,
        b.boutique                                            AS nom_boutique,
        CASE
            WHEN ed.id_etat IS NULL   THEN NULL
            WHEN ed.nbr_Jour <= 90    THEN 'Chaud'
            WHEN ed.nbr_Jour <= 365   THEN 'Tiede'
            ELSE 'Froid'
        END                                                   AS couleur,
        TRIM(CONCAT(COALESCE(u.prenom,''),' ',
                    COALESCE(u.nom,'')))                      AS commercial
    FROM commentaires c
    LEFT JOIN boutique          b  ON b.id  = c.boutique
    LEFT JOIN Etat_Distribution ed ON ed.id_b = c.boutique
    LEFT JOIN utilisateur       u  ON u.id  = c.utilisateur
    WHERE c.date >= (CURDATE() - INTERVAL 13 MONTH)
    """
)

ventes_commandes_agent = _data_view(
    """
    SELECT
        cb.id                                                 AS id_cmde,
        cb.date,
        cb.montant,
        CASE WHEN CAST(cb.etat AS UNSIGNED)=1
             THEN 'LIVREE' ELSE 'NON LIVREE'
        END                                                   AS etat,
        TRIM(CONCAT(COALESCE(u.prenom,''),' ',
                    COALESCE(u.nom,'')))                      AS commercial,
        COALESCE(SUM(d.quantite), 0)                         AS qte_cmdee
    FROM commande_boutique cb
    LEFT JOIN utilisateur             u ON u.id = cb.utilisateur
    LEFT JOIN detail_commande_boutique d ON d.commande_boutique = cb.id
    GROUP BY cb.id, cb.date, cb.montant, cb.etat, commercial
    """
)

ventes_affectations = _data_view(
    """
    SELECT
        ac.boutique                                          AS id_boutique,
        b.boutique                                           AS nom_boutique,
        TRIM(CONCAT(COALESCE(u.prenom,''),' ',
                    COALESCE(u.nom,'')))                     AS commercial
    FROM affectation_commercial ac
    LEFT JOIN boutique    b ON b.id = ac.boutique
    LEFT JOIN utilisateur u ON u.id = ac.utilisateur
    """
)

# ─────────────────────────────────────────────────────────────
# Usine
# ─────────────────────────────────────────────────────────────

usine_chargement = _data_view(
    """
    SELECT fc.id                                              AS id_fiche,
           fc.date,
           dc.squantite                                       AS qte_chargement,
           COALESCE(cat.categorie, 'Non renseigne')           AS produit,
           COALESCE(CONCAT(v.immatriculation,' - ',v.modele),
                    'Non renseigne')                          AS vehicule
    FROM   fiche_chargement    fc
    JOIN   details_chargement  dc  ON dc.fiche_chargement = fc.id
    LEFT JOIN categorie        cat ON cat.id = dc.categorie
    LEFT JOIN vehicule         v   ON v.id   = fc.vehicule
    """
)

usine_retour = _data_view(
    """
    SELECT rm.id                                              AS id_retour,
           rm.date,
           drm.quantite                                       AS qte_retour,
           COALESCE(cat.categorie, 'Non renseigne')           AS produit,
           COALESCE(CONCAT(v.immatriculation,' - ',v.modele),
                    'Non renseigne')                          AS vehicule
    FROM   retour_marchandise        rm
    JOIN   detail_retour_marchandise drm ON drm.retour_marchandise = rm.id
    LEFT JOIN categorie              cat ON cat.id = drm.categorie
    LEFT JOIN vehicule               v   ON v.id   = rm.vehicule
    """
)

usine_production = _data_view(
    """
    SELECT fp.id                                       AS id_fiche,
           fp.date,
           dp.quantite,
           COALESCE(NULLIF(c.categorie,''), 'Autre')  AS produit
    FROM   fiche_production  fp
    JOIN   detail_production dp ON dp.production = fp.id
    LEFT JOIN categorie      c  ON c.id = dp.categorie
    """
)

usine_mouvements = _data_view(
    """
    SELECT m.id AS id_mouv, m.timestamp AS date, m.direction,
           dm.quantite,
           COALESCE(NULLIF(cat.categorie,''), 'Autre') AS produit,
           dm.fourniture_id,
           COALESCE(f.libelle, '') AS fourniture
    FROM mouvement m
    JOIN detail_mouvement dm ON dm.mouvement_id = m.id
    LEFT JOIN categorie cat ON cat.id = dm.categorie_id
    LEFT JOIN fourniture f ON f.id = dm.fourniture_id
    WHERE (m.archive IS NULL OR CAST(m.archive AS UNSIGNED)=0)
      AND m.timestamp >= (CURDATE() - INTERVAL 13 MONTH)
    """
)

usine_fournitures = _data_view("SELECT libelle, quantite FROM fourniture")

usine_vehicules = _data_view(
    """
    SELECT ftv.id, ftv.date, ftv.carburant, ftv.kilometrage,
           ftv.consommation, ftv.reste, ftv.Max, ftv.Min,
           CAST(ftv.plein AS UNSIGNED) AS plein,
           v.immatriculation, v.marque, v.modele, v.chauffeur,
           CONCAT(v.immatriculation,' - ',v.marque) AS label_veh
    FROM fiche_technique_vehicule ftv
    LEFT JOIN vehicule v ON v.id = ftv.vehicule_id
    """
)
