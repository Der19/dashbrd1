"""
Connexion a la base MADJINDO3 (donnees Ventes & Commandes / Usine).

Cette base vit sur un serveur MySQL distinct de la base Django par defaut
(`DATABASES['default']`) et n'a pas de modeles Django (schema historique,
gere jusqu'ici par l'appli Streamlit BI-LOCAL). On y accede donc en SQL brut
via mysql-connector-python plutot que via l'ORM/DATABASES de Django : c'est
exactement ce que fait deja BI-LOCAL/database.py, porte ici pour que ce
module vive dans la meme API que le reste (ddstock, ddmaintoto, rbnb...).

Note driver : le pilote officiel Django (mysqlclient) echoue a se connecter
a ce serveur ("Authentication plugin 'mysql_native_password' cannot be
loaded") car son compte `analyste` utilise cet ancien plugin d'authentification,
que les librairies MySQL client recentes n'embarquent plus. mysql-connector-python
(driver pur Python) gere ce plugin nativement, d'ou son usage ici.

Chaque requete HTTP ouvre sa propre connexion et la referme a la fin (voir
BiDatabase.__enter__/__exit__) : ce module est appele depuis des vues DRF
executees en parallele par plusieurs threads, et une connexion mysql-connector
partagee entre threads corrompt le socket ("Bad file descriptor").
"""
import mysql.connector
from django.conf import settings


class BiDatabase:
    """Connexion MADJINDO3 de courte duree, utilisable comme context manager."""

    def __enter__(self):
        self._conn = mysql.connector.connect(**settings.MADJINDO3_DB_CONFIG)
        self._cursor = self._conn.cursor(dictionary=True, buffered=True)
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        try:
            self._cursor.close()
        except Exception:
            pass
        try:
            self._conn.close()
        except Exception:
            pass

    def fetch_query(self, query, params=None):
        self._cursor.execute(query, params or None)
        return self._cursor.fetchall()

    def fetch_one(self, query, params=None):
        self._cursor.execute(query, params or None)
        return self._cursor.fetchone()

    def get_user(self, email):
        """Recupere un utilisateur par email (compte/utilisateur/profil), avec son role applicatif."""
        row = self.fetch_one(
            """
            SELECT u.id        AS id_user,
                   c.email     AS username,
                   c.password,
                   u.nom,
                   u.prenom,
                   u.etat      AS actif,
                   p.nom       AS profil_nom
            FROM compte c
            JOIN utilisateur u          ON c.utilisateur_id = u.id
            LEFT JOIN profil_utilisateur pu ON pu.utilisateur = u.id
            LEFT JOIN profil p          ON p.id = pu.profil
            WHERE c.email = %s
            LIMIT 1
            """,
            (email,),
        )
        if row:
            row["role"] = settings.MADJINDO3_ROLE_MAP.get(row.get("profil_nom", ""), "commercial")
        return row
