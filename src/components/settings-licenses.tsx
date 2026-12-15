import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function SettingsLicenses() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>À propos et licences</CardTitle>
        <CardDescription>
          Story Creator est distribué sous licence MIT. Les composants tiers
          conservent leurs licences propres.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>
          <strong>Application :</strong> MIT (voir le fichier LICENSE et
          docs/LICENSES.md).
        </p>
        <p>
          <strong>Voix locales Piper :</strong> Siwis et MLS en CC-BY 4.0
          (attribution affichée dans Réglages → Voix), Gilles en CC0. La voix
          Tom (AGPLv3) est exclue.
        </p>
        <p>
          <strong>Moteur Piper (sidecar) :</strong> conçu par OHF-Voice, licence
          GPL-3.0-or-later (espeak-ng GPL-3.0), processus séparé.
        </p>
        <p>
          <strong>ffmpeg/ffprobe :</strong> builds GPL, processus séparés ;
          licences et offres de source amont disponibles dans
          docs/LICENSES.md.
        </p>
      </CardContent>
    </Card>
  )
}
