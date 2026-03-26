const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Tähän kopioidaan aiemmin määrittelemäsi TEHDAS_SAANNOT ja LISTA_DATA
const TEHDAS_SAANNOT = {
    "KM": { minM2_vakio: 0.2, minM2_kark: 1.0, minM2_lami: 0.4, muotolisa_prosentti: 50, cnc_minimi: 15.00, hinnat: { tsh: 4.00, krh: 6.00, fasetti20: 15.00, reika: 4.60, jyrsinta: 14.50 }, ylikoko_kerroin: 1.0 },
    "WG": { minM2_vakio: 0.3, minM2_kark: 0.3, minM2_lami: 0.4, muotolisa_prosentti: 50, cnc_minimi: 50.00, hinnat: { tsh: 4.00, krh: 6.00, fasetti20: 15.00, reika: 5.00, jyrsinta: 15.00 }, ylikoko_kerroin: 1.20 },
    "KÄSIN": { minM2_vakio: 0.3, minM2_kark: 0.3, minM2_lami: 0.4, muotolisa_prosentti: 50, cnc_minimi: 50.00, hinnat: { tsh: 4.00, krh: 6.00, fasetti20: 15.00, reika: 5.00, jyrsinta: 15.00 }, ylikoko_kerroin: 1.20 }
};

// Simuloitu tietokanta (Tämän voi myöhemmin hakea dynaamisesti Google Sheetsistä)
const DB_hinnat = {
    "44.2 Optiwhite": { "KM": 65.00, "WG": 65.00 },
    "Kirkas Float 8mm": { "KM": 25.00, "WG": 28.00 }
};

// Asetukset (Korotus ja kate)
const asetukset = { korotus: 1.0, kate: 2.5 }; 

// --- TÄSSÄ ON RAJAPINTA, JOTA TEKOÄLY KUTSUU ---
app.post('/api/laske-hinta', (req, res) => {
    try {
        const valinnat = req.body; // Tekoäly lähettää mitat ja tyypit tässä

        let m2 = (valinnat.leveys * valinnat.korkeus) / 1000000;
        let jm = ((valinnat.leveys + valinnat.korkeus) * 2) / 1000;
        let kpl = valinnat.kpl || 1;

        // Etsitään halvin tehdas (yksinkertaistettu versio aiemmasta logiikastasi)
        let ostoM2Hinta = DB_hinnat[valinnat.lasityyppi] ? DB_hinnat[valinnat.lasityyppi]["WG"] : 50; 
        
        let s = TEHDAS_SAANNOT["WG"]; // Käytetään tässä esimerkissä WG:tä
        let laskutusAla = Math.max(m2, s.minM2_vakio);
        
        // Karkaistu/laminoitu tuplahionta-tarkistus
        let isKarkLami = valinnat.tuoteryhma === "Karkaistu / laminoitu";
        let hiontaKerroin = isKarkLami ? 2 : 1;

        let hiontaKpl = 0;
        if (valinnat.hTyyppi === 'krh') hiontaKpl += (jm * s.hinnat.krh * hiontaKerroin);
        // ... muut hionnat ja reiät ...

        // Lasketaan tukkuosto
        let ostoKoko = (ostoM2Hinta * laskutusAla + hiontaKpl) * kpl;

        // Lasketaan myyntihinta asiakkaalle (ALV 0%)
        let myyntiVeroton = ostoKoko * asetukset.kate;
        // Verollinen (25.5%)
        let myyntiVerollinen = myyntiVeroton * 1.255;

        // Palautetaan hinta tekoälylle!
        res.json({
            status: "success",
            tukku_arvio: ostoKoko.toFixed(2),
            veroton_hinta: myyntiVeroton.toFixed(2),
            verollinen_hinta: myyntiVerollinen.toFixed(2)
        });

    } catch (error) {
        res.status(500).json({ status: "error", message: error.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Turvallinen AI-backend käynnissä portissa ${PORT}`);
});