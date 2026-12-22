package com.johntyler.irontide.online

import com.johntyler.irontide.engine.EngineJson
import com.johntyler.irontide.engine.FinishedWar
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Signed in, each war on this device goes to the account once, with its line and never its report (#261). Web: profile-sync.test.ts; iOS: IronTideTests. */
class ProfileSyncTest {
    private val line = """{"v":1,"power":"G","rounds":13,"share":0.25,"big":1942000,"neg":-3.5,"won":false,"none":null,"buys":{"inf":[3,2,0]},"tags":["a","b"]}"""
    private val json = """{"id":"w1","finishedAt":"2026-12-16T10:00:00.123Z","power":"G","team":"Axis","result":"loss","rounds":13,"winner":"Allies","reason":"r","html":"<p>report</p>","line":$line}"""

    private fun war(id: String) = FinishedWar(id = id, finishedAt = "", power = "G", team = "Axis", result = "win", rounds = 1, winner = "Axis", reason = "")

    @Test
    fun theLineSurvivesStorageExactly() {
        val war = EngineJson.decodeFromString(FinishedWar.serializer(), json)
        assertEquals(EngineJson.parseToJsonElement(line), war.line)
        val stored = EngineJson.encodeToString(ListSerializer(FinishedWar.serializer()), listOf(war))
        assertEquals(listOf(war), EngineJson.decodeFromString(ListSerializer(FinishedWar.serializer()), stored))
        // a war from before lines still decodes
        assertNull(EngineJson.decodeFromString(FinishedWar.serializer(), """{"id":"w0","finishedAt":"x","power":"J","team":"Axis","result":"win","rounds":9,"winner":"Axis","reason":"r"}""").line)
    }

    @Test
    fun theUploadCarriesTheLineAndNotTheReport() {
        val war = EngineJson.decodeFromString(FinishedWar.serializer(), json)
        val sent = profileWarsBody(listOf(war, war(id = "w0")))["wars"]!!.jsonArray
        val first = sent[0].jsonObject
        assertEquals("w1", first["id"]!!.jsonPrimitive.content)
        assertNull(first["html"])
        assertEquals(EngineJson.parseToJsonElement(line), first["line"])
        assertNull(sent[1].jsonObject["line"])
    }

    @Test
    fun sendsOnlyTheWarsNotSentYetOldestFirst() {
        val wars = listOf(war("w3"), war("w2"), war("w1")) // newest first, as the profile keeps them
        assertEquals(listOf("w1", "w2", "w3"), OnlineService.unsentWars(wars, emptySet()).map { it.id })
        assertEquals(listOf("w2"), OnlineService.unsentWars(wars, setOf("w1", "w3")).map { it.id })
        assertTrue(OnlineService.unsentWars(wars, setOf("w1", "w2", "w3")).isEmpty())
        assertEquals(500, OnlineService.PROFILE_BATCH)
    }
}
