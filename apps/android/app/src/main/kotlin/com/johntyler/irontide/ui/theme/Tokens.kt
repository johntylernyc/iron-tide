// GENERATED from packages/design/tokens.json by `pnpm tokens`. Do not edit.
package com.johntyler.irontide.ui.theme

object Tokens {
    const val ink = "#15110c"
    const val ink2 = "#1d1812"
    const val ink3 = "#28211a"
    const val line = "#3a3126"
    const val lineSoft = "#2b241b"
    const val text = "#efe6d0"
    const val dim = "#a39577"
    const val faint = "#968a6e"
    const val brass = "#d6a94a"
    const val brass2 = "#b8892e"
    const val paper = "#eadcb6"
    const val paperInk = "#2c2110"
    const val good = "#4fae73"
    const val bad = "#cf5a49"
    const val warn = "#f0a03c"
    const val pctLow = "#3b6fb6"
    const val pctMid = "#9a8f6c"
    const val pctHigh = "#c8483a"
    val powers: Map<String, String> = mapOf("J" to "#d4a017", "B" to "#7a3fb0", "G" to "#4a5d73", "A" to "#2f9e4f", "R" to "#c0392b", "N" to "#9a8f6c")
    val teams: Map<String, String> = mapOf("Allies" to "#2f6fe0", "Axis" to "#0a0a0b", "edge" to "#9b9279")
    /** Label colour on a button filled with the power colour. */
    val powerInks: Map<String, String> = mapOf("J" to "#231806", "B" to "#ffffff", "G" to "#ffffff", "A" to "#0d1d12", "R" to "#ffffff", "N" to "#231806")
    const val arrowCasing = "#1b140a"
    const val arrowCasingAlpha = 0.85f
    const val arrowWidth = 3.6f
    const val arrowCasingWidth = 7.2f
    const val fontUI = "Inter"
    const val fontSerif = "Cormorant Garamond"
    const val fontCaps = "Cinzel"
    /** Text sizes (sp) and the minimum tap target (dp), shared with the web and iOS. */
    const val textBody = 15f
    const val textSmall = 13.5f
    const val textMicro = 12f
    const val minTarget = 40f
    const val radius =10f
    const val radiusSmall = 7f
    /** Currency mark (cog-coin), polygons in a 24-unit box, filled even-odd. */
    const val currencyBox = 24f
    val currencyPolys: List<List<Pair<Float, Float>>> = listOf(
        listOf(20.88f to 9.25f, 23.43f to 10.04f, 23.43f to 13.96f, 20.88f to 14.75f, 20.23f to 16.34f, 21.47f to 18.7f, 18.7f to 21.47f, 16.34f to 20.23f, 14.75f to 20.88f, 13.96f to 23.43f, 10.04f to 23.43f, 9.25f to 20.88f, 7.66f to 20.23f, 5.3f to 21.47f, 2.53f to 18.7f, 3.77f to 16.34f, 3.12f to 14.75f, 0.57f to 13.96f, 0.57f to 10.04f, 3.12f to 9.25f, 3.77f to 7.66f, 2.53f to 5.3f, 5.3f to 2.53f, 7.66f to 3.77f, 9.25f to 3.12f, 10.04f to 0.57f, 13.96f to 0.57f, 14.75f to 3.12f, 16.34f to 3.77f, 18.7f to 2.53f, 21.47f to 5.3f, 20.23f to 7.66f),
        listOf(18.2f to 12f, 18.15f to 12.81f, 17.99f to 13.6f, 17.73f to 14.37f, 17.37f to 15.1f, 16.92f to 15.77f, 16.38f to 16.38f, 15.77f to 16.92f, 15.1f to 17.37f, 14.37f to 17.73f, 13.6f to 17.99f, 12.81f to 18.15f, 12f to 18.2f, 11.19f to 18.15f, 10.4f to 17.99f, 9.63f to 17.73f, 8.9f to 17.37f, 8.23f to 16.92f, 7.62f to 16.38f, 7.08f to 15.77f, 6.63f to 15.1f, 6.27f to 14.37f, 6.01f to 13.6f, 5.85f to 12.81f, 5.8f to 12f, 5.85f to 11.19f, 6.01f to 10.4f, 6.27f to 9.63f, 6.63f to 8.9f, 7.08f to 8.23f, 7.62f to 7.62f, 8.23f to 7.08f, 8.9f to 6.63f, 9.63f to 6.27f, 10.4f to 6.01f, 11.19f to 5.85f, 12f to 5.8f, 12.81f to 5.85f, 13.6f to 6.01f, 14.37f to 6.27f, 15.1f to 6.63f, 15.77f to 7.08f, 16.38f to 7.62f, 16.92f to 8.23f, 17.37f to 8.9f, 17.73f to 9.63f, 17.99f to 10.4f, 18.15f to 11.19f),
        listOf(15.6f to 12f, 15.57f to 12.47f, 15.48f to 12.93f, 15.33f to 13.38f, 15.12f to 13.8f, 14.86f to 14.19f, 14.55f to 14.55f, 14.19f to 14.86f, 13.8f to 15.12f, 13.38f to 15.33f, 12.93f to 15.48f, 12.47f to 15.57f, 12f to 15.6f, 11.53f to 15.57f, 11.07f to 15.48f, 10.62f to 15.33f, 10.2f to 15.12f, 9.81f to 14.86f, 9.45f to 14.55f, 9.14f to 14.19f, 8.88f to 13.8f, 8.67f to 13.38f, 8.52f to 12.93f, 8.43f to 12.47f, 8.4f to 12f, 8.43f to 11.53f, 8.52f to 11.07f, 8.67f to 10.62f, 8.88f to 10.2f, 9.14f to 9.81f, 9.45f to 9.45f, 9.81f to 9.14f, 10.2f to 8.88f, 10.62f to 8.67f, 11.07f to 8.52f, 11.53f to 8.43f, 12f to 8.4f, 12.47f to 8.43f, 12.93f to 8.52f, 13.38f to 8.67f, 13.8f to 8.88f, 14.19f to 9.14f, 14.55f to 9.45f, 14.86f to 9.81f, 15.12f to 10.2f, 15.33f to 10.62f, 15.48f to 11.07f, 15.57f to 11.53f),
        listOf(14f to 12f, 13.98f to 12.26f, 13.93f to 12.52f, 13.85f to 12.77f, 13.73f to 13f, 13.59f to 13.22f, 13.41f to 13.41f, 13.22f to 13.59f, 13f to 13.73f, 12.77f to 13.85f, 12.52f to 13.93f, 12.26f to 13.98f, 12f to 14f, 11.74f to 13.98f, 11.48f to 13.93f, 11.23f to 13.85f, 11f to 13.73f, 10.78f to 13.59f, 10.59f to 13.41f, 10.41f to 13.22f, 10.27f to 13f, 10.15f to 12.77f, 10.07f to 12.52f, 10.02f to 12.26f, 10f to 12f, 10.02f to 11.74f, 10.07f to 11.48f, 10.15f to 11.23f, 10.27f to 11f, 10.41f to 10.78f, 10.59f to 10.59f, 10.78f to 10.41f, 11f to 10.27f, 11.23f to 10.15f, 11.48f to 10.07f, 11.74f to 10.02f, 12f to 10f, 12.26f to 10.02f, 12.52f to 10.07f, 12.77f to 10.15f, 13f to 10.27f, 13.22f to 10.41f, 13.41f to 10.59f, 13.59f to 10.78f, 13.73f to 11f, 13.85f to 11.23f, 13.93f to 11.48f, 13.98f to 11.74f)
    )
}

/** Deco Inlay Streamline skin (0.4.7 UI overhaul): light paper chrome, muted national tints on controls. */
object DecoTokens {
    const val paper = "#fdfbf2"
    const val wash = "#f6efdc"
    const val home = "#f3ecd9"
    const val line = "#c9b98f"
    const val lineSoft = "#ddd2b4"
    const val ink = "#33291a"
    const val dim = "#8a7a58"
    const val faint = "#a4977a"
    const val brass = "#8a6d2c"
    const val brass2 = "#6e5620"
    const val brassInk = "#fdfbf2"
    const val good = "#3f7352"
    const val bad = "#8e3b2f"
    const val warn = "#a8842e"
    const val draw = "#c5bba2"
    const val row = "#f7f1df"
    const val stepno = "#e3d6ae"
    const val assaultWash = "#f3e6e0"
    const val warnWash = "#f7eed8"
    /** Edge (and gradient bottom) of a control filled with the power's muted tint; N is the brass default. */
    val powerEdge: Map<String, String> = mapOf("J" to "#a9872a", "B" to "#5e4383", "G" to "#49586c", "A" to "#3b7450", "R" to "#7c382c", "N" to "#8a6d2c")
    /** Top of that gradient. */
    val powerTop: Map<String, String> = mapOf("J" to "#c9a53c", "B" to "#7a5aa0", "G" to "#5d7089", "A" to "#4f8f63", "R" to "#9a493a", "N" to "#cfab5e")
    /** Label colour on a control filled with the power's muted tint. */
    val powerInk: Map<String, String> = mapOf("J" to "#2a1f06", "B" to "#f4eefc", "G" to "#eef3f8", "A" to "#eefaf2", "R" to "#f8edea", "N" to "#3a2c08")
    const val fontDisplay = "Cinzel"
    const val fontAnnotation = "Cormorant Garamond"
    const val fontBody = "Barlow Condensed"
    const val fontControl = "Jost"
    const val radiusCard = 14f
    const val radiusSmall = 10f
    const val radiusFloat = 18f
}
