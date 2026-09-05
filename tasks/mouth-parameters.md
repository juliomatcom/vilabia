# Mouth parameters — review request

The fourteen viseme shapes as numbers, exported from `src/lib/mouth/shape.ts`. Reviewed once against clinical articulatory phonetics; not yet checked by a speech therapist watching it move.

## What each parameter means

Every parameter runs from 0 to 1. The renderer interpolates between shapes, so intermediate values are meaningful.

| Parameter    | 0                                         | 1                                                            |
| :----------- | :---------------------------------------- | :----------------------------------------------------------- |
| `open`       | Lips touching, mouth closed               | Jaw dropped as far as speech requires                        |
| `width`      | Lips pursed, corners drawn in and forward | Corners pulled wide towards the ears                         |
| `round`      | No rounding, lips flat against the teeth  | Lips fully rounded and pushed forward                        |
| `upperTeeth` | Upper teeth hidden by the lip             | Upper teeth fully exposed                                    |
| `lowerTeeth` | Lower teeth hidden                        | Lower teeth fully exposed                                    |
| `tongue`     | Tongue not visible                        | Tongue tip protruding between the teeth (≈0.5 = behind them) |
| `lipTuck`    | Lower lip in its normal position          | Lower lip rolled in under the upper teeth                    |

## The table

```csv
viseme,open,width,round,upperTeeth,lowerTeeth,tongue,lipTuck,lipThickness
REST,0.00,0.40,0.00,0.00,0.00,0.00,0.00,0.20
BILABIAL,0.00,0.30,0.00,0.00,0.00,0.00,0.00,0.30
LABIODENTAL,0.06,0.40,0.00,0.50,0.00,0.00,0.90,0.20
INTERDENTAL,0.22,0.45,0.00,0.50,0.00,1.00,0.00,0.20
DENTAL,0.20,0.45,0.00,0.55,0.00,0.55,0.00,0.20
SIBILANT,0.12,0.60,0.00,0.80,0.60,0.00,0.00,0.10
POSTALVEOLAR,0.25,0.25,0.80,0.50,0.35,0.00,0.00,0.80
PALATAL,0.25,0.68,0.00,0.45,0.00,0.45,0.00,0.10
VELAR,0.25,0.40,0.00,0.35,0.00,0.00,0.00,0.20
A,1.00,0.55,0.00,0.45,0.30,0.30,0.00,0.30
E,0.45,0.80,0.00,0.40,0.20,0.00,0.00,0.10
I,0.20,1.00,0.00,0.60,0.35,0.00,0.00,0.00
O,0.60,0.15,0.80,0.00,0.00,0.00,0.00,0.70
U,0.30,0.00,1.00,0.00,0.00,0.00,0.00,1.00
```

Which letters and sounds each code covers is in `wiki-llm/visemes.md`.

## Prompt for the review

```
Estoy construyendo una aplicación de lectura labial para español peninsular. La boca se dibuja en 2D, de frente, y cada visema se define con siete parámetros numéricos de 0 a 1. El programa interpola entre esos valores para animar la boca, así que los números tienen que ser coherentes entre sí, no solo correctos por separado.

Significado de cada parámetro (0 a 1):
- open: 0 labios en contacto, boca cerrada; 1 mandíbula descendida al máximo del habla.
- width: 0 labios fruncidos, comisuras hacia dentro y adelante; 1 comisuras muy estiradas hacia las orejas.
- round: 0 sin redondeamiento, labios planos; 1 labios totalmente redondeados y adelantados (protrusión).
- upperTeeth: 0 dientes superiores tapados por el labio; 1 dientes superiores totalmente a la vista.
- lowerTeeth: lo mismo para los dientes inferiores.
- tongue: 0 lengua no visible; 0,5 lengua visible detrás de los dientes; 1 punta de la lengua asomando entre los dientes.
- lipTuck: 0 labio inferior en posición normal; 1 labio inferior metido bajo los incisivos superiores.

Cada visema agrupa varios fonemas que se ven igual en los labios:
REST silencio · BILABIAL /p/ /b/ /m/ · LABIODENTAL /f/ · INTERDENTAL /θ/ · DENTAL /t/ /d/ /n/ /l/ /ɾ/ /r/ · SIBILANT /s/ · POSTALVEOLAR /tʃ/ · PALATAL /ʝ/ /ʎ/ /ɲ/ · VELAR /k/ /ɡ/ /x/ · A /a/ · E /e/ · I /i/ · O /o/ · U /u/

Esta es la tabla actual:

[pegar aquí el CSV de arriba]

Quiero una revisión desde la fonética articulatoria clínica y la práctica logopédica de lectura labiofacial, teniendo en cuenta que:
- El objetivo de esta primera versión es una articulación clara y algo exagerada, como la de una logopeda demostrando un sonido, no el habla natural.
- Los fonemas que comparten visema tienen que verse iguales: eso es intencionado y no hay que corregirlo.
- Los visemas distintos sí tienen que distinguirse a simple vista mirando solo la boca.
- La protrusión se dibuja de frente, así que solo puede sugerirse con anchura, grosor de labio y sombreado.

Dime, en este orden:
1. Qué valores concretos están mal y por qué, con el número que propones en su lugar. Cita el parámetro y el visema.
2. Qué pares de visemas quedarían demasiado parecidos con estos números y qué parámetro conviene tocar para separarlos.
3. Qué parámetro falta, si es que falta alguno, para que estas catorce formas sean distinguibles en un dibujo de frente.
4. Devuélveme la tabla completa corregida en el mismo formato CSV, sin explicaciones dentro de la tabla.
```
