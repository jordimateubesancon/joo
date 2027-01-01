# Research: Mapa dels llocs

Condicions dels serveis consultades el 2027-01-01. Poden canviar sense avís: cal tornar-les a mirar si
es canvia la manera de fer-los servir.

## 1. On es desa la posició

- **Decision**: `nodes.atributs.posicio = { lat, lon }`, sense migració.
- **Rationale**: `atributs` és `jsonb` i ja s'hi desen els camps opcionals; els permisos actuals
  deixen canviar-lo als membres. Els elements ja es carreguen amb els atributs.
- **Alternatives considered**: dues columnes a `nodes` (una migració, i buides a tots els altres tipus).

## 2. Que desar una cosa no n'esborri una altra

- **Decision**: `posaPosicio` rellegeix els atributs abans de desar, com `posaGenere`, i «Edita»
  actualitza els que té carregats, sense tocar el formulari.
- **Rationale**: «Desa» escriu tots els atributs a partir dels que hi havia en obrir «Edita»; sense
  actualitzar-los, esborraria la posició acabada de posar (FR-013).
- **Alternatives considered**: desar la posició amb «Desa» (es podria confirmar un punt i perdre'l en
  sortir).

## 3. Llibreria del mapa

- **Decision**: Leaflet 1.9.4, carregada només en obrir un mapa.
- **Rationale**: és l'última versió estable; la 2.0 encara és beta. Si la càrrega falla, surt el mateix
  avís que si fallen les imatges.
- **Alternatives considered**: la 2.0 beta; `react-leaflet`; un mapa incrustat.

## 4. Cerca per nom: Nominatim

[Condicions d'ús](https://operations.osmfoundation.org/policies/nominatim/). Les que ens afecten, i com
es compleixen:

| Condició | Què fa joO |
|---|---|
| Màxim 1 petició per segon, sumant tots els usuaris | Una per cada «Busca»; `cercaLloc` en deixa passar 1 segon entre dues, i el botó s'atura mentre busca |
| Prohibit buscar mentre s'escriu | Només en prémer «Busca» |
| Identificar l'aplicació (Referer o User-Agent) | El navegador envia el Referer; no es posa cap `Referrer-Policy` que ho impedeixi |
| Citar l'origen | Sota els resultats i al mapa |
| Desar resultats per no repetir peticions | Es recorden mentre joO és obert |
| Poder canviar de servei | Apartat 6 |
| No enviar-hi dades personals ni confidencials | El camp surt buit, amb l'ajuda «un poble, una platja…» |

- **Petició**: `q` amb el text, `format=jsonv2`, `limit=5` i `accept-language=ca`. Els tres últims són
  fixos i no diuen res de qui busca. `lat` i `lon` arriben com a text i s'han de convertir.
- **Límit conegut**: el màxim d'un segon es compleix a cada aparell, no entre tots. Amb una família
  n'hi ha prou; si joO el fan servir moltes, caldrà un servei propi o de pagament.
- **Alternatives considered**: un servidor intermedi (una peça més per mantenir).

## 5. Imatges del mapa: OpenStreetMap

[Condicions d'ús](https://operations.osmfoundation.org/policies/tiles/).

- **Decision**: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, amb «© OpenStreetMap contributors»
  sempre visible, el Referer del navegador i la memòria cau normal. No es descarrega cap zona per
  endavant ni es desa per fer-la servir sense connexió.
- **Rationale**: gratuït i sense clau. No garanteixen el servei i el poden tallar sense avisar: per
  això el mapa és una segona manera de mirar els llocs, mai l'única (FR-017).
- **Alternatives considered**: serveis amb clau (registre, i una clau visible al navegador).

## 6. Canviar de servei

- **Decision**: dues variables opcionals, `VITE_MAPA_URL` i `VITE_CERCA_URL`, amb les adreces d'aquí per
  defecte.
- **Rationale**: es canvien a GitHub i es torna a publicar, sense tocar codi ni que ningú s'instal·li
  res. Un servei amb un altre format de resposta sí que demanaria codi.
- **Alternatives considered**: desar-les a Supabase (una taula per a un cas que potser no arriba).

## 7. Proposta de les fotos

- **Decision**: per cada foto amb posició es compten les que en són a menys de 500 m. Guanya la que en
  té més, i es proposa el punt mitjà del seu grup. Si hi ha empat, la primera per ordre de les fotos.
- **Rationale**: una foto feta lluny no desvia el punt, i la foto principal decideix els empats.
- **Alternatives considered**: la mitjana de totes (cauria entre dos indrets); només la principal
  (sovint no porta posició).

## 8. Llocs que se sobreposen

- **Decision**: els que es tapen a l'apropament actual surten junts, amb una foto i el número; tocar-los
  obre la llista per triar.
- **Rationale**: un sol comportament, que també serveix per a dos llocs al mateix punt.
- **Alternatives considered**: acostar el mapa en tocar-los (no resol els del mateix punt); una
  extensió de Leaflet.

## 9. Quina zona es veu

- **Decision**: en obrir-lo i quan canvia la cerca, els llocs que queden, sense acostar-se més que a
  escala de poble. En tornar d'un lloc, la zona d'abans. Sense cap posició, una vista general d'Europa.
- **Rationale**: si no s'ajustés, una cerca podria deixar a la vista una zona buida.

## 10. Seguretat dels noms

- **Decision**: els noms es posen al mapa com a text, mai com a HTML; també els resultats de la cerca.
- **Rationale**: Leaflet interpreta com a HTML el que rep en un text.
