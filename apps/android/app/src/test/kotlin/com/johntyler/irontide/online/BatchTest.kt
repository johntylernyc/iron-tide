package com.johntyler.irontide.online

import com.johntyler.irontide.engine.OnlineVM
import org.junit.Assert.assertEquals
import org.junit.Test

/** Moves queued in a row go in one request (#244): only plain moves at the head of the queue, never dice, undo or cancel. iOS: OnlineTests. */
class BatchTest {
    private fun move(seq: Int, type: String) =
        OnlineVM.Outgoing(seq = seq, kind = "action", requestId = "t-$seq", action = """{"type":"$type"}""", expect = if (type == "endPhase") """{"phase":"combat_move"}""" else null)

    @Test
    fun takesTheLeadingMovesWithNoDice() {
        val box = listOf(move(1, "move"), move(2, "move"), move(3, "endPhase"), move(4, "fight"), move(5, "move"))
        assertEquals(listOf(1, 2, 3), OnlineService.batchOf(box).map { it.seq }) // stops at the battle: its dice go on their own
        assertEquals(0, OnlineService.batchOf(listOf(move(1, "fight"), move(2, "move"))).size)
        assertEquals(0, OnlineService.batchOf(listOf(OnlineVM.Outgoing(seq = 1, kind = "undo", requestId = "u"), move(2, "move"))).size)
        assertEquals(OnlineService.BATCH_MAX, OnlineService.batchOf((1..80).map { move(it, "buy") }).size)
        for (dice in listOf("fight", "retreat", "raid", "research")) assertEquals(1, OnlineService.batchOf(listOf(move(1, "move"), move(2, dice))).size)
    }
}
