// Lancer : npm test (dans renderer/). Teste le code de main/src/obs : il n'a pas de dépendance à Electron.
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { nomDuMort, mortRetenue, mortsDesLignes } from '../../main/src/obs/mort.ts'
import { calculerAuthentification } from '../../main/src/obs/authentification.ts'
import { fusionnerConfigObs, PORT_OBS } from '../../main/src/obs/configObsWebsocket.ts'
import { cheminAutorise, parserPlage, typeVideo } from '../../main/src/obs/cheminsServis.ts'
import { reglageRecu } from '../../main/src/obs/reglage.ts'

const LIGNE = '2026/12/07 17:47:01 3134560197 cffb06be [INFO Client 268] : CovenCastWhenBoredOut has been slain.'

test('une ligne "has been slain" donne le nom du personnage', () => {
  assert.equal(nomDuMort(LIGNE), 'CovenCastWhenBoredOut')
})

test('une autre ligne du journal n\'est pas une mort', () => {
  assert.equal(nomDuMort('2026/12/07 17:47:01 1 a [INFO Client 268] : Bob has been slain by a rat'), null)
  assert.equal(nomDuMort('2026/12/07 17:47:01 1 a [INFO Client 268] : @From Bob: has been slain.'), null)
  assert.equal(nomDuMort('2026/12/07 17:47:01 1 a [INFO Client 268] : Tu as gagné un niveau'), null)
})

test('liste vide : toutes les morts ; sinon seulement les personnages réglés, sans tenir compte de la casse', () => {
  assert.equal(mortRetenue('Autre', []), true)
  assert.equal(mortRetenue('covencastwhenboredout', ['CovenCastWhenBoredOut']), true)
  assert.equal(mortRetenue('Autre', ['CovenCastWhenBoredOut']), false)
})

test('mortsDesLignes ignore les morts de personnages non suivis', () => {
  const autre = LIGNE.replace('CovenCastWhenBoredOut', 'Ami')
  assert.deepEqual(mortsDesLignes([LIGNE, autre, 'bruit'], ['CovenCastWhenBoredOut']), ['CovenCastWhenBoredOut'])
})

// Mot de passe, salt et challenge viennent de la doc officielle (protocol.md, Authentication), mais la doc
// ne donne PAS la chaîne attendue pour ces entrées. Le résultat ci-dessous n'est donc pas officiel : il a été
// calculé de façon indépendante avec openssl (sha256 binaire, base64) et sert à détecter une régression.
test('authentification obs-websocket : entrées de la doc, résultat recalculé avec openssl', () => {
  const salt = 'lM1GncleQOaCu9lT1yeUZhFYnqhsLLP1G5lAGo3ixaI='
  const challenge = '+IxH4CnCiqpX1rM9scsNynZzbOe4KhDeYcTNS3PDaeY='
  assert.equal(
    calculerAuthentification('supersecretpassword', salt, challenge),
    '1Ct943GAT+6YQUUX47Ia/ncufilbe6+oD6lY+5kaCu4='
  )
})

test('authentification : le mot de passe, le salt et le challenge changent tous le résultat', () => {
  const base = calculerAuthentification('a', 'b', 'c')
  assert.notEqual(calculerAuthentification('x', 'b', 'c'), base)
  assert.notEqual(calculerAuthentification('a', 'x', 'c'), base)
  assert.notEqual(calculerAuthentification('a', 'b', 'x'), base)
})

test('config obs-websocket absente : écrite complète avec le mot de passe d\'APT', () => {
  const { config, modifiee } = fusionnerConfigObs(null, 'mdp')
  assert.equal(modifiee, true)
  assert.deepEqual(config, { server_enabled: true, server_port: PORT_OBS, auth_required: true, server_password: 'mdp' })
})

test('config existante conforme : rien à réécrire', () => {
  const { modifiee } = fusionnerConfigObs({
    server_enabled: true, server_port: 4455, auth_required: true, server_password: 'mdp'
  }, 'mdp')
  assert.equal(modifiee, false)
})

test('config existante : seules les clés nécessaires changent, les autres sont gardées', () => {
  const existante = { server_enabled: false, server_port: 4455, alerts_enabled: true, first_load: false }
  const { config, modifiee } = fusionnerConfigObs(existante, 'mdp')
  assert.equal(modifiee, true)
  assert.equal(config.server_enabled, true)
  assert.equal(config.alerts_enabled, true)
  assert.equal(config.first_load, false)
  assert.deepEqual(existante, { server_enabled: false, server_port: 4455, alerts_enabled: true, first_load: false })
})

test('chemin servi : un fichier du dossier OBS passe', () => {
  assert.equal(cheminAutorise('/Users/x/Movies', '/Users/x/Movies/clip.mp4'), '/Users/x/Movies/clip.mp4')
  assert.equal(cheminAutorise('/Users/x/Movies', '/Users/x/Movies/sous/clip.mp4'), '/Users/x/Movies/sous/clip.mp4')
})

test('chemin servi : tout chemin qui sort du dossier est refusé', () => {
  assert.equal(cheminAutorise('/Users/x/Movies', '/Users/x/Movies/../.ssh/id_rsa'), null)
  assert.equal(cheminAutorise('/Users/x/Movies', '/Users/x/Movies-secret/clip.mp4'), null)
  assert.equal(cheminAutorise('/Users/x/Movies', '/etc/passwd'), null)
  assert.equal(cheminAutorise('/Users/x/Movies', 'clip.mp4'), null)
  assert.equal(cheminAutorise('', '/Users/x/Movies/clip.mp4'), null)
})

test('plage vidéo : début-fin, début seul, hors fichier', () => {
  assert.deepEqual(parserPlage('bytes=0-99', 1000), { debut: 0, fin: 99 })
  assert.deepEqual(parserPlage('bytes=500-', 1000), { debut: 500, fin: 999 })
  assert.deepEqual(parserPlage('bytes=500-5000', 1000), { debut: 500, fin: 999 })
  assert.equal(parserPlage('bytes=2000-', 1000), null)
  assert.equal(parserPlage(undefined, 1000), null)
})

test('type vidéo : seules les extensions de clip sont servies', () => {
  assert.equal(typeVideo('/a/clip.MP4'), 'video/mp4')
  assert.equal(typeVideo('/a/notes.txt'), null)
})

test('overlay d\'une version antérieure, sans section rejeuMort : rejeu inactif au lieu d\'un plantage', () => {
  assert.equal(reglageRecu(undefined).actif, false)
  const reglage = { actif: true, personnages: ['CovenCastWhenBoredOut'], dureeSecondes: 30, motDePasse: 'x' }
  assert.deepEqual(reglageRecu(reglage), reglage)
})
