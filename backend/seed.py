"""
Seed script — Phase 7.

Usage:
    cd backend/
    source venv/bin/activate
    python -m seed

Inserts 5 modules, 20 lessons, 35+ scenarios.
Safe to re-run: clears content tables first.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.database import SessionLocal
from app.models import Attempt, Lesson, Module, Progress, Scenario, SkillStats


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _info(content: str) -> dict:
    return {"type": "info", "content": content}


def _recap(content: str) -> dict:
    return {"type": "recap", "content": content}


def _q(content: str, choices: list, correct: str) -> dict:
    return {
        "type": "question",
        "content": content,
        "choices": [{"id": c[0], "label": c[1]} for c in choices],
        "correct_choice_id": correct,
    }


def _drill(content: str, choices: list, correct: str) -> dict:
    return {
        "type": "drill",
        "content": content,
        "choices": [{"id": c[0], "label": c[1]} for c in choices],
        "correct_choice_id": correct,
    }


def _lesson(module_id, lesson_type, title, order_index, screens, skill_tags,
            estimated_time_seconds=300, difficulty=1, xp_reward=10):
    return Lesson(
        module_id=module_id,
        lesson_type=lesson_type,
        title=title,
        order_index=order_index,
        estimated_time_seconds=estimated_time_seconds,
        difficulty=difficulty,
        content_json={
            "screens": screens,
            "skill_tags": skill_tags,
            "xp_reward": xp_reward,
        },
    )


# ---------------------------------------------------------------------------
# Seed
# ---------------------------------------------------------------------------

def seed():
    db = SessionLocal()

    # Delete in FK-safe order: dependents first
    db.query(SkillStats).delete()
    db.query(Attempt).delete()
    db.query(Progress).delete()
    db.query(Scenario).delete()
    db.query(Lesson).delete()
    db.query(Module).delete()
    db.commit()

    # -----------------------------------------------------------------------
    # MODULES
    # -----------------------------------------------------------------------
    m1 = Module(id=1, title="Foundations", description="Core poker concepts every player must know: hand rankings, position, pot odds, and basic terminology.", order_index=1)
    m2 = Module(id=2, title="Preflop Basics", description="Which hands to play, when to raise, how position affects your preflop strategy, and value vs bluffing.", order_index=2)
    m3 = Module(id=3, title="Flop Fundamentals", description="Continuation bets, board texture reading, flop decision making, and bet sizing.", order_index=3)
    m4 = Module(id=4, title="Counting Outs", description="Learn to count your outs, apply the rule of 2 and 4, and make mathematically sound decisions.", order_index=4)
    m5 = Module(id=5, title="Mental Game", description="Preflop ranges, bankroll management, and discipline — the habits that separate winning players.", order_index=5)

    db.add_all([m1, m2, m3, m4, m5])
    db.flush()

    # -----------------------------------------------------------------------
    # LESSONS
    # -----------------------------------------------------------------------
    lessons = [

        # ===================================================================
        # MODULE 1: Foundations
        # ===================================================================

        # --- Lesson 1: Hand Rankings (concept, 8 screens) ---
        _lesson(
            module_id=1,
            lesson_type="concept",
            title="Hand Rankings",
            order_index=1,
            estimated_time_seconds=420,
            difficulty=1,
            skill_tags=["hand_rankings"],
            screens=[
                _info("## Why Hand Rankings Matter\n\nBefore you can make a single decision at the poker table, you need to know one thing: **does my hand beat my opponent's hand?**\n\nHand rankings are the foundation of every poker decision. This lesson takes 7 minutes. Let's build it right."),
                _info("## The Top 5 Hands\n\n1. **Royal Flush** — A K Q J T of the same suit. Unbeatable.\n2. **Straight Flush** — Five sequential cards of one suit. (e.g. 9 8 7 6 5 of spades)\n3. **Four of a Kind** — Four cards of the same rank. (e.g. 4 4 4 4)\n4. **Full House** — Three of a kind plus a pair. (e.g. K K K 7 7)\n5. **Flush** — Five cards of the same suit, not in sequence."),
                _info("## The Bottom 5 Hands\n\n6. **Straight** — Five sequential cards, any suits. (e.g. 8 7 6 5 4)\n7. **Three of a Kind** — Three cards of the same rank.\n8. **Two Pair** — Two different pairs. (e.g. A A 9 9)\n9. **One Pair** — Two cards of the same rank.\n10. **High Card** — No combination. Best single card wins.\n\nIf no player has at least a pair, the player with the highest card wins."),
                _info("## The Tricky Comparisons\n\nTwo rankings trip up beginners every time:\n\n**Flush beats a Straight** — Suits beat sequences. A flush is harder to make because all five cards must share a suit.\n\n**Full House beats a Flush** — You need *both* three-of-a-kind AND a pair, which is rarer than five suited cards.\n\nMemory trick: count the constraints. A full house has more constraints than a flush."),
                _info("## Reading the Board\n\nYou always use the best **5-card combination** from your 2 hole cards + 5 community cards.\n\n**Example:** You hold K♠ 7♦. Board: K♥ K♦ 7♠ 2♣ 9♥\n\nYour best hand: **Full House** — K K K 7 7 (three kings + pair of sevens).\n\nYou do NOT use all 7 cards — only the best 5."),
                _q(
                    "You hold A♠ 2♠ and the board is K♠ Q♠ J♠ T♠ 5♥.\n\nWhat hand do you have?",
                    [("a", "Straight"), ("b", "Flush"), ("c", "Royal Flush"), ("d", "Straight Flush")],
                    "d",
                ),
                _q(
                    "Which hand wins?\n\n**Player A:** Full House (Q Q Q 3 3)\n**Player B:** Flush (A K J 9 7 of hearts)",
                    [("a", "Player A — Full House"), ("b", "Player B — Flush"), ("c", "They tie")],
                    "a",
                ),
                _recap("## Key Takeaways\n\n- Suit > Sequence: **Flush beats Straight**\n- Full House beats Flush (harder to make)\n- You always use your best 5-card combination\n- Royal Flush is the best possible hand\n\n**Quick ranking:** Royal > Straight Flush > Quads > Full House > Flush > Straight > Trips > Two Pair > Pair > High Card"),
            ],
        ),

        # --- Lesson 2: Hand Rankings Quiz (quiz, 6 screens) ---
        _lesson(
            module_id=1,
            lesson_type="quiz",
            title="Hand Rankings Quiz",
            order_index=2,
            estimated_time_seconds=300,
            difficulty=1,
            skill_tags=["hand_rankings"],
            screens=[
                _q(
                    "Which hand beats a flush?",
                    [("a", "Straight"), ("b", "Three of a Kind"), ("c", "Full House"), ("d", "Two Pair")],
                    "c",
                ),
                _q(
                    "You hold K♠ K♥. Board: K♦ 7♣ 7♠ 2♥ 9♦.\n\nWhat is your best hand?",
                    [("a", "Three of a Kind (Kings)"), ("b", "Full House (Kings full of Sevens)"), ("c", "Two Pair (Kings and Sevens)")],
                    "b",
                ),
                _q(
                    "Which starting hand is strongest preflop?",
                    [("a", "A♠ A♥ (pocket Aces)"), ("b", "K♠ Q♠ (suited King-Queen)"), ("c", "J♠ T♠ (suited connectors)")],
                    "a",
                ),
                _q(
                    "Player A has a pair of Kings. Player B has a pair of Aces. Board: 5 6 7 8 9 (rainbow).\n\nWho wins?",
                    [("a", "Player A — pair of Kings"), ("b", "Player B — pair of Aces"), ("c", "Neither — both players use the board straight")],
                    "c",
                ),
                _q(
                    "You hold 9♠ 8♠. Board: 7♠ 6♠ 5♠ K♥ 2♦.\n\nWhat hand do you have?",
                    [("a", "Flush"), ("b", "Straight"), ("c", "Straight Flush"), ("d", "Full House")],
                    "c",
                ),
                _recap("## Hand Rankings — Quick Reference\n\nRoyal Flush > Straight Flush > Four of a Kind > Full House > Flush > Straight > Three of a Kind > Two Pair > One Pair > High Card\n\n**Remember:** The board plays for everyone. Always find your best 5-card hand."),
            ],
        ),

        # --- Lesson 3: Position Basics (concept, 8 screens) ---
        _lesson(
            module_id=1,
            lesson_type="concept",
            title="Position Basics",
            order_index=3,
            estimated_time_seconds=420,
            difficulty=1,
            skill_tags=["position"],
            screens=[
                _info("## Position Is Power\n\nIn poker, **position** means where you sit relative to the dealer button. It may be the single most important concept in the game.\n\nActing **last** gives you information — you see what everyone else does before you decide. Acting **first** means you're flying blind."),
                _info("## The Positions\n\nIn a typical 6-player game:\n\n- **UTG (Under the Gun)** — First to act preflop. Worst position.\n- **MP (Middle Position)** — Middle of the table.\n- **CO (Cutoff)** — One seat right of the button. Strong position.\n- **BTN (Button)** — Dealer. Acts last on every postflop street. **Best position.**\n- **SB (Small Blind)** — First to act postflop. Worst position after the flop.\n- **BB (Big Blind)** — Last to act preflop. First after preflop."),
                _info("## Why Position Wins Money\n\nWhen you act **last** (in position):\n- You see if opponents check, bet, or raise before deciding\n- You can take free cards when checked to\n- You can bluff more effectively\n- You can control pot size\n\nWhen you act **first** (out of position):\n- You must guess what opponents will do\n- Harder to bluff; harder to extract value\n- You face range disadvantage"),
                _info("## Positional Hand Selection\n\nPosition changes which hands are profitable:\n\n**Button (BTN):** You can play a wide range — any pair, most aces, suited connectors, suited one-gappers.\n\n**UTG:** You should play a *much tighter* range — only strong hands like big pairs, AK, AQ, KQ.\n\n**Rule of thumb:** The earlier your position, the stronger your hand needs to be."),
                _info("## Positional Example\n\nYou hold 7♠ 6♠ (suited connectors).\n\n- **UTG:** Fold. Too early, too speculative.\n- **CO or BTN:** Raise or call. Great hand to play in position — you can set-mine, hit straights/flushes, and bluff effectively.\n\nSame hand. Completely different decision based on position."),
                _q(
                    "Which position acts LAST postflop (after the flop)?",
                    [("a", "Small Blind"), ("b", "Big Blind"), ("c", "Button"), ("d", "UTG")],
                    "c",
                ),
                _q(
                    "You're UTG and dealt 7♥ 6♥. What should you do?",
                    [("a", "Raise — suited connectors are always strong"), ("b", "Fold — too speculative from early position"), ("c", "Limp in and hope to flop well")],
                    "b",
                ),
                _recap("## Position — The Golden Rules\n\n1. **Button is the best seat** — you act last every postflop street\n2. **Tighten your range from early position** — UTG needs stronger hands\n3. **Loosen your range from late position** — CO/BTN can play more hands\n4. **Position advantage compounds** — information leads to better decisions all the way to the river"),
            ],
        ),

        # --- Lesson 4: Position Quiz (quiz, 6 screens) ---
        _lesson(
            module_id=1,
            lesson_type="quiz",
            title="Position Quiz",
            order_index=4,
            estimated_time_seconds=270,
            difficulty=1,
            skill_tags=["position"],
            screens=[
                _q(
                    "Which position acts FIRST preflop (not counting blinds)?",
                    [("a", "Button"), ("b", "UTG"), ("c", "Cutoff"), ("d", "Small Blind")],
                    "b",
                ),
                _q(
                    "You're on the Button. The action folds to you. What should you consider?",
                    [("a", "Play tight — the Button is risky"), ("b", "Raise a wide range — you act last postflop"), ("c", "Always limp — don't build big pots out of position")],
                    "b",
                ),
                _q(
                    "You're in the Small Blind. The Button raises. Why is the Small Blind a tough spot to call from?",
                    [("a", "You have to put in extra money"), ("b", "You act first on every postflop street"), ("c", "You can't re-raise from the Small Blind")],
                    "b",
                ),
                _q(
                    "In a 6-max game, which two positions are generally considered 'late position'?",
                    [("a", "UTG and MP"), ("b", "CO and BTN"), ("c", "SB and BB")],
                    "b",
                ),
                _q(
                    "You hold A♣ 9♣ from UTG. What is the best action?",
                    [("a", "Raise — Ace-nine suited is a premium hand"), ("b", "Fold — too weak from early position"), ("c", "Limp and see the flop cheaply")],
                    "b",
                ),
                _recap("## Position Checklist\n\n- Early position (UTG/MP): play only strong hands\n- Late position (CO/BTN): widen your range significantly\n- Small Blind: the worst position postflop — be selective\n- Acting last = more information = better decisions"),
            ],
        ),

        # --- Lesson 5: Pot Odds Fundamentals (concept, 8 screens) [NEW] ---
        _lesson(
            module_id=1,
            lesson_type="concept",
            title="Pot Odds Fundamentals",
            order_index=5,
            estimated_time_seconds=480,
            difficulty=2,
            skill_tags=["pot_odds"],
            screens=[
                _info("## Why Math Wins\n\nPot odds let you answer the question every poker player faces: *Is this call profitable in the long run?*\n\nYou don't need to be a mathematician. You need one simple ratio and the discipline to use it consistently."),
                _info("## What Are Pot Odds?\n\nPot odds = the ratio of the **call size** to the **total pot after your call**.\n\n**Formula:**\nPot odds (%) = Call / (Pot + Call)\n\n**Example:**\n- Pot: $80\n- Opponent bets: $20\n- You must call $20 into a pot of $100 (80 + 20)\n- Pot odds = 20 / 100 = **20%**\n\nIf your hand wins more than 20% of the time, the call is profitable."),
                _info("## Equity: How Often Do You Win?\n\nYour **equity** is your hand's winning probability.\n\nIf you have a flush draw after the flop, you have roughly 9 outs × 2 = **~18% equity** on the turn, or 9 × 4 = **~36% equity** with two cards to come.\n\n*(The 2-and-4 rule is covered in the Counting Outs module.)*\n\nIf your equity **exceeds** the pot odds percentage, call. If it falls short, fold."),
                _info("## A Complete Example\n\nPot: $100. Opponent bets $50. You're on a flush draw (9 outs).\n\n1. Pot odds = 50 / (100 + 50) = 50/150 = **33%**\n2. Equity on the turn (one card) = 9 × 2 = **18%**\n3. 18% < 33% → **Fold is correct**\n\nBut if you have two cards to come:\n- Equity = 9 × 4 = **36%**\n- 36% > 33% → **Call is correct** (barely)"),
                _info("## Implied Odds\n\nPot odds assume you win exactly what's in the pot now. **Implied odds** account for money your opponent may bet on future streets if you hit your draw.\n\nIf you expect to win $200 more when you hit, your implied pot is effectively larger, making a call profitable even when raw pot odds say fold.\n\n**Use implied odds when:** drawing to a hand that is well-disguised (like a flush or straight) and your opponent is likely to call a big bet."),
                _q(
                    "Pot: $60. Villain bets $20. What are your pot odds?",
                    [("a", "20%"), ("b", "25%"), ("c", "33%"), ("d", "50%")],
                    "b",
                ),
                _q(
                    "Your pot odds are 25% and your estimated equity is 30%. What should you do?",
                    [("a", "Fold — you need better odds"), ("b", "Call — your equity exceeds the pot odds"), ("c", "Raise — always raise with equity")],
                    "b",
                ),
                _recap("## Pot Odds — Core Formula\n\n**Pot odds % = Call ÷ (Pot + Call)**\n\nIf your **equity > pot odds %** → Call is profitable\nIf your **equity < pot odds %** → Fold\n\nAdd implied odds when your draw is disguised and the pot has room to grow."),
            ],
        ),

        # --- Lesson 6: Pot Odds Quiz (quiz, 6 screens) [NEW] ---
        _lesson(
            module_id=1,
            lesson_type="quiz",
            title="Pot Odds Quiz",
            order_index=6,
            estimated_time_seconds=270,
            difficulty=2,
            skill_tags=["pot_odds"],
            screens=[
                _q(
                    "Pot: $100. Villain bets $100. What are your pot odds?",
                    [("a", "25%"), ("b", "33%"), ("c", "50%"), ("d", "67%")],
                    "c",
                ),
                _q(
                    "Your pot odds are 40%. Your flush draw gives you about 20% equity (one card to come). What's the correct play?",
                    [("a", "Call — 20% is close enough"), ("b", "Fold — 20% equity doesn't meet the 40% required"), ("c", "Raise — represent strength")],
                    "b",
                ),
                _q(
                    "Pot: $200. Villain bets $50. You have an open-ended straight draw (~32% equity with two cards to come). Should you call?",
                    [("a", "Yes — pot odds ~20%, equity 32%, so call is profitable"), ("b", "No — straight draws are too speculative"), ("c", "Only if you have position")],
                    "a",
                ),
                _q(
                    "What are implied odds?",
                    [("a", "The money in the pot right now"), ("b", "Extra money you expect to win on future streets when you hit"), ("c", "Your opponent's chip count")],
                    "b",
                ),
                _q(
                    "When are implied odds most useful?",
                    [("a", "When you have top pair"), ("b", "When drawing to a disguised hand and villain will call big bets"), ("c", "When you're bluffing")],
                    "b",
                ),
                _recap("## Pot Odds Summary\n\n**Formula:** Call ÷ (Pot + Call) = Required equity %\n\n**If equity > required %** → profitable call\n**If equity < required %** → fold (unless implied odds justify it)\n\nImplied odds matter most with disguised draws against calling stations."),
            ],
        ),

        # ===================================================================
        # MODULE 2: Preflop Basics
        # ===================================================================

        # --- Lesson 7: Starting Hand Selection (concept, 8 screens) ---
        _lesson(
            module_id=2,
            lesson_type="concept",
            title="Starting Hand Selection",
            order_index=1,
            estimated_time_seconds=420,
            difficulty=1,
            skill_tags=["hand_selection"],
            screens=[
                _info("## The Most Common Mistake\n\nMost losing players play **too many hands**. They see a hand like K♦ 7♦ and think it looks pretty. It does. But in most situations, it loses money.\n\nStarting hand selection is about playing hands that have a structural edge — not hands that look nice."),
                _info("## Premium Hands — Always Play\n\nThese hands are profitable from any position:\n\n- **AA, KK, QQ, JJ** — Big pairs. Raise and often re-raise.\n- **AK (suited or offsuit)** — Strong Broadway cards. Raise from anywhere.\n- **TT** — Borderline premium. Raise from most positions.\n\nWith these hands, your goal is to build a pot and get opponents to commit with worse holdings."),
                _info("## Strong Hands — Play From Most Positions\n\n- **99, 88** — Solid pairs. Raise from MP, CO, BTN.\n- **AQ, AJ (suited)** — Good aces. Raise from CO/BTN, be selective from early positions.\n- **KQ (suited)** — Connected Broadway. Strong from late position.\n- **Suited connectors (76s, 87s, 98s)** — Speculative but powerful. Play from CO/BTN.\n\nFrom UTG, focus only on the premium category."),
                _info("## Hands to Avoid (Trap Hands)\n\nThese hands *look* good but lose money over time:\n\n- **K7o, Q8o, J9o** — Offsuit, disconnected. Hard to make strong hands.\n- **A2o–A9o** — Weak aces. You often make second-best hands.\n- **Any hand out of position** — Position is a multiplier. A weak hand out of position is even weaker.\n\n**If you're unsure whether to play a hand from UTG — fold.**"),
                _info("## Suited Cards: Why They Matter\n\nSuited hands (both cards of the same suit) add roughly **2-4% equity** versus their offsuit counterparts.\n\nThat's because they can make flush draws that win extra pots. AQ♠ is meaningfully better than AQ offsuit. KJ♠ is significantly better than KJo.\n\nAlways note whether your hand is suited when selecting starting hands."),
                _q(
                    "You're UTG in a 6-max game. You're dealt Q♣ 8♦. What's the best action?",
                    [("a", "Raise — Queen-high hands are strong"), ("b", "Fold — too weak from early position"), ("c", "Limp in and see a cheap flop")],
                    "b",
                ),
                _q(
                    "Which of these is a premium hand you can raise from any position?",
                    [("a", "A♥ 7♦"), ("b", "K♠ J♦"), ("c", "A♠ K♣"), ("d", "Q♥ 9♥")],
                    "c",
                ),
                _recap("## Starting Hand Hierarchy\n\n**Always raise:** AA, KK, QQ, JJ, TT, AK\n**Raise from late position:** 99–77, AQ, AJs, KQs, suited connectors\n**Fold from UTG:** anything not in the top tier\n\n**The golden rule:** Suited beats offsuit. Position beats a marginal hand."),
            ],
        ),

        # --- Lesson 8: Preflop Decision Quiz (quiz, 7 screens) ---
        _lesson(
            module_id=2,
            lesson_type="quiz",
            title="Preflop Decision Quiz",
            order_index=2,
            estimated_time_seconds=330,
            difficulty=2,
            skill_tags=["hand_selection", "position"],
            screens=[
                _q(
                    "UTG raises. You're in the BB with K♠ Q♦. Should you call?",
                    [("a", "Yes — KQ is too good to fold"), ("b", "Fold — KQo is dominated by UTG's range"), ("c", "Re-raise — always 3-bet premium hands")],
                    "b",
                ),
                _q(
                    "You're on the Button with 8♠ 7♠. Everyone folds to you. What do you do?",
                    [("a", "Fold — suited connectors are weak"), ("b", "Raise — suited connectors in position are profitable"), ("c", "Limp — don't build a big pot with speculative hands")],
                    "b",
                ),
                _q(
                    "You hold A♦ A♣ UTG. The best action is?",
                    [("a", "Limp — trap your opponents"), ("b", "Raise — build the pot with the best hand"), ("c", "Fold — too risky to play out of position")],
                    "b",
                ),
                _q(
                    "CO raises. You're SB with T♥ 9♥. What's the best play?",
                    [("a", "Call — suited connectors are good"), ("b", "Fold — you'll be out of position the whole hand"), ("c", "3-bet — represent strength")],
                    "b",
                ),
                _q(
                    "An opponent limps UTG. You're on the BTN with A♠ K♥. What do you do?",
                    [("a", "Limp behind — match their bet"), ("b", "Raise — isolate the limper with a premium hand"), ("c", "Fold — AK needs re-raises to be profitable")],
                    "b",
                ),
                _q(
                    "Which factor should most influence your hand selection preflop?",
                    [("a", "The suit of your cards"), ("b", "Your position at the table"), ("c", "Your chip stack size"), ("d", "The time of day")],
                    "b",
                ),
                _recap("## Preflop Decision Framework\n\n1. **Position first** — where are you relative to the button?\n2. **Hand strength second** — does this hand play well here?\n3. **Raise or fold** — limping is usually a leak\n4. **Fold suited connectors out of position** — position cancels the equity advantage"),
            ],
        ),

        # --- Lesson 9: Open-Raise Drill (drill, 7 screens) ---
        _lesson(
            module_id=2,
            lesson_type="drill",
            title="Open-Raise Drill",
            order_index=3,
            estimated_time_seconds=360,
            difficulty=2,
            skill_tags=["hand_selection", "position"],
            screens=[
                _info("## Open-Raise Drill\n\nIn each scenario, decide whether to **raise** (open the pot) or **fold**. Everyone has folded to you.\n\nYou're playing 6-max. Focus on **position + hand strength**."),
                _drill(
                    "You're UTG. Hand: J♦ T♦. Action to you. Fold or raise?",
                    [("a", "Raise"), ("b", "Fold")],
                    "b",
                ),
                _drill(
                    "You're CO. Hand: A♥ 9♥. Everyone folds to you. Fold or raise?",
                    [("a", "Raise"), ("b", "Fold")],
                    "a",
                ),
                _drill(
                    "You're BTN. Hand: 5♠ 4♠. Everyone folds to you. Fold or raise?",
                    [("a", "Raise — position makes this playable"), ("b", "Fold — too weak to play")],
                    "a",
                ),
                _drill(
                    "You're UTG. Hand: K♣ K♦. Action to you. Fold or raise?",
                    [("a", "Raise"), ("b", "Limp to trap"), ("c", "Fold")],
                    "a",
                ),
                _drill(
                    "You're SB (everyone folded). Hand: Q♣ 7♦. Fold or raise?",
                    [("a", "Raise — heads up against the BB"), ("b", "Fold — Q7o out of position loses money")],
                    "b",
                ),
                _recap("## Open-Raise Rules\n\n- UTG: Only top-tier hands (AA–TT, AK, AQ)\n- CO: Add 99–77, AJs, KQs, suited connectors\n- BTN: Widen significantly — fold only trash\n- SB vs BB heads up: still need a decent hand — offsuit garbage loses\n\n**Default action: raise or fold. Limping is rarely correct.**"),
            ],
        ),

        # --- Lesson 10: Value Betting vs Bluffing (concept, 8 screens) [NEW] ---
        _lesson(
            module_id=2,
            lesson_type="concept",
            title="Value Betting vs Bluffing",
            order_index=4,
            estimated_time_seconds=420,
            difficulty=2,
            skill_tags=["value_betting", "bluffing"],
            screens=[
                _info("## Two Reasons to Bet\n\nThere are exactly two good reasons to put chips in the pot:\n\n1. **Value** — You have a strong hand and want worse hands to call.\n2. **Bluff** — You have a weak hand and want better hands to fold.\n\nEvery bet you make should serve one of these purposes. Bets that do neither are **mistakes**."),
                _info("## Value Betting\n\nA value bet is profitable when your opponent calls with **worse hands** more often than better hands.\n\n**Example:** You hold A♠ A♦. Board: A♥ 8♣ 3♠. You have top set.\n\nYou bet. What does your opponent call with? Any pair, any draw, maybe two pair. All of them lose to your set. **This is a pure value bet.**"),
                _info("## The Value Bet Test\n\nBefore betting for value, ask:\n\n*When my opponent calls, does he usually have a better hand or a worse hand?*\n\n- If mostly worse → bet for value\n- If mostly better or equal → check or consider bluffing\n\nThis test prevents **thin value bets** that lose money because you're called too often by better hands."),
                _info("## Bluffing Fundamentals\n\nA bluff is profitable when your opponent **folds** often enough to justify the risk.\n\n**Fold equity formula (simplified):** If you bet 1/2 pot, you need the opponent to fold >33% of the time to profit.\n\n**Good bluff candidates:**\n- Hands with no showdown value\n- Boards that hit your **perceived range** better than your opponent's\n- Opponents who fold too often"),
                _info("## Balancing Value and Bluffs\n\nA balanced player bets with **both strong hands AND bluffs** in similar spots. This makes you hard to read.\n\n- If you only bet with strong hands, opponents fold when you bet and call when you check.\n- If you bluff too much, opponents always call.\n\n**Rule of thumb:** For every 2 value bets, have 1 bluff in your range at pot-sized bet sizes."),
                _q(
                    "You hold T♠ T♦. Board: T♣ 8♥ 3♦. You have top set. Opponent checks to you. What's the best action?",
                    [("a", "Check — don't scare them away"), ("b", "Bet for value — your set beats all draws and pairs"), ("c", "Fold — the board is dangerous")],
                    "b",
                ),
                _q(
                    "You hold A♦ 2♦ on a board of K♠ Q♣ J♥ (rainbow). You missed everything. Opponent checks. What do you do?",
                    [("a", "Bet — this board hits your range"), ("b", "Check — you have no equity and bluffing here is thin"), ("c", "Raise all-in")],
                    "b",
                ),
                _recap("## Value vs Bluff Checklist\n\n**Value bet when:**\n- You beat most of opponent's calling range\n- The pot needs protection against draws\n\n**Bluff when:**\n- You have no showdown value\n- Opponent folds often enough\n- Board hits your perceived range\n\n**Never bet just because you feel like it.** Every bet needs a reason."),
            ],
        ),

        # --- Lesson 11: Bet Sizing Basics (concept, 8 screens) [NEW] ---
        _lesson(
            module_id=2,
            lesson_type="concept",
            title="Bet Sizing Basics",
            order_index=5,
            estimated_time_seconds=420,
            difficulty=2,
            skill_tags=["bet_sizing"],
            screens=[
                _info("## Size Matters\n\nHow much you bet is just as important as whether you bet. The wrong size can cost you value on strong hands and waste chips on bluffs.\n\nThis lesson covers the three core bet sizes and when to use each."),
                _info("## Common Bet Sizes\n\nBet sizes are described as a fraction of the pot:\n\n- **1/3 pot** (~33%) — Small. Gets thin calls. Good for dry boards and thin value.\n- **1/2 pot** (~50%) — Standard. Balanced between value and bluff. Most common size.\n- **2/3 to 3/4 pot** (~65–75%) — Large. More pressure. Good for draws and strong value.\n- **Full pot (100%)** — Polarized. You either have a monster or you're bluffing hard."),
                _info("## Bet Sizing for Value\n\nFor value bets, size based on **what your opponent will call**.\n\n- **Dry board (A 7 2 rainbow):** Bet small (1/3–1/2 pot). No draws. Opponent's range is mostly pairs and missed hands. Extract thin value.\n- **Wet board (J♠ T♠ 9♣):** Bet large (2/3–full pot). Many draws. You want to charge them to draw and take the pot now."),
                _info("## Bet Sizing for Bluffs\n\nFor bluffs, your size must be **large enough** to make opponent fold.\n\n- Small bluffs fail — opponents call getting great odds.\n- Large bluffs work because opponents need more equity to call profitably.\n\n**Match your bluff size to your value size** in the same spot — this keeps your range balanced and harder to exploit."),
                _info("## Preflop Raise Sizing\n\nStandard open-raise: **2.5x to 3x the big blind** (e.g., raise to $6 at $1/$2).\n\nAdjust up if:\n- There are limpers already (add 1BB per limper)\n- You're out of position (raise slightly larger)\n\n3-bet sizing: **3x the original raise** in position, **4x out of position**."),
                _q(
                    "Board: A♠ 7♥ 2♦ (dry). You have A♣ K♣ (top pair, top kicker). Best bet size?",
                    [("a", "1/3 pot — dry board, extract thin value"), ("b", "Full pot — protect your hand"), ("c", "Check — disguise your hand strength")],
                    "a",
                ),
                _q(
                    "Board: J♠ T♠ 9♣ (very wet). You have J♣ J♦ (top set). Best bet size?",
                    [("a", "1/3 pot — you have the best hand, no rush"), ("b", "2/3 to full pot — charge draws and protect"), ("c", "Check-raise — let them bet first")],
                    "b",
                ),
                _recap("## Bet Sizing Quick Guide\n\n| Situation | Size |\n|---|---|\n| Dry board, thin value | 1/3 pot |\n| Standard continuation bet | 1/2 pot |\n| Wet board or large draws | 2/3–3/4 pot |\n| Polarized bluff or monster | Full pot |\n| Preflop open raise | 2.5x–3x BB |\n\nMatch bluff sizes to value bet sizes. Never bet \"just a little\" to bluff."),
            ],
        ),

        # ===================================================================
        # MODULE 3: Flop Fundamentals
        # ===================================================================

        # --- Lesson 12: Continuation Betting (concept, 8 screens) ---
        _lesson(
            module_id=3,
            lesson_type="concept",
            title="Continuation Betting",
            order_index=1,
            estimated_time_seconds=420,
            difficulty=2,
            skill_tags=["c_betting"],
            screens=[
                _info("## What Is a C-Bet?\n\nA **continuation bet** (c-bet) is when the preflop aggressor bets on the flop, regardless of whether the flop helped their hand.\n\nIf you raised preflop and the flop comes, your opponent(s) expect you to bet — because you showed strength before the flop. The c-bet leverages that expectation."),
                _info("## Why C-Bets Work\n\nThe math is on your side:\n\n- Any given player misses the flop **~67% of the time**\n- When your opponent misses, they'll fold to a reasonable bet\n- Even if YOU miss the flop, your opponent doesn't know that\n\nA c-bet of 1/2 pot needs the opponent to fold only **33%** of the time to be profitable."),
                _info("## When to C-Bet\n\n**C-bet when:**\n- The board is dry (A 7 2 rainbow) — few draws, your range hits it harder\n- You have a strong hand and want to build the pot\n- You have a backdoor draw or overcards to the board\n- You're in position\n\n**Skip the c-bet when:**\n- The board connects well with the caller's range (low connected boards: 8 7 6)\n- Multiple opponents — bluffing is harder in multiway pots\n- You have showdown value and want to see a free card"),
                _info("## Board Texture and C-Bets\n\n**Dry board (A♠ 7♦ 2♣):** C-bet almost always. Few draws, your range advantage is highest.\n\n**Semi-wet board (Q♠ J♦ 8♣):** C-bet selectively — with strong hands and good bluffs only.\n\n**Wet/connected board (9♠ 8♠ 7♦):** Check back more often unless you have strong value. This board hits the caller's range hard."),
                _info("## C-Bet Sizing\n\n**On dry boards:** bet small — 1/3 pot. You don't need to charge draws because there aren't many.\n\n**On wet boards:** bet large if you do c-bet — 2/3 to 3/4 pot. Charge the draws.\n\n**In multiway pots:** if you c-bet, bet large. Multiple opponents means lower fold frequency — you need a larger size to compensate."),
                _q(
                    "You raised preflop with A♠ K♠. Flop: A♦ 7♣ 2♥. Opponent checks. Should you c-bet?",
                    [("a", "Yes — dry board, top pair, build the pot"), ("b", "No — check behind to pot control"), ("c", "No — the board is too dangerous")],
                    "a",
                ),
                _q(
                    "You raised preflop with K♠ Q♠. Flop: 8♦ 7♣ 6♥. Opponent checks. Should you c-bet?",
                    [("a", "Yes — always c-bet as the preflop raiser"), ("b", "No — this board hits the caller's range hard; check back"), ("c", "Yes, but only half pot")],
                    "b",
                ),
                _recap("## C-Bet Rules of Thumb\n\n1. Dry boards = c-bet more often, smaller sizes\n2. Wet/connected boards = c-bet less often, larger sizes when you do\n3. Skip c-bets in multiway pots unless you have strong value\n4. You only need opponent to fold 33% for a 1/2-pot c-bet to profit\n5. C-bet with both strong hands AND bluffs to stay balanced"),
            ],
        ),

        # --- Lesson 13: C-Bet Drill (drill, 7 screens) ---
        _lesson(
            module_id=3,
            lesson_type="drill",
            title="C-Bet Drill",
            order_index=2,
            estimated_time_seconds=360,
            difficulty=3,
            skill_tags=["c_betting", "bet_sizing"],
            screens=[
                _info("## C-Bet Decision Drill\n\nYou raised preflop from the BTN. One caller (BB). For each flop, decide: **c-bet or check back?**\n\nFocus on board texture and your hand's connection to the flop."),
                _drill(
                    "Hand: A♥ K♦. Flop: A♠ 8♣ 3♦ (dry). Opponent checks. C-bet or check?",
                    [("a", "C-bet — top pair, top kicker on a dry board"), ("b", "Check — protect pot control")],
                    "a",
                ),
                _drill(
                    "Hand: K♦ Q♣. Flop: 9♠ 8♠ 7♣. Opponent checks. C-bet or check?",
                    [("a", "C-bet — you're the preflop aggressor"), ("b", "Check — connected board hits caller's range; you have no piece")],
                    "b",
                ),
                _drill(
                    "Hand: J♠ T♠. Flop: J♦ 8♣ 3♥. Opponent checks. C-bet or check?",
                    [("a", "C-bet — top pair on a fairly dry board"), ("b", "Check — medium pair, pot control")],
                    "a",
                ),
                _drill(
                    "Hand: A♣ 2♣. Flop: K♦ 7♠ 2♦ (two diamonds). Opponent checks. C-bet or check?",
                    [("a", "C-bet small — paired bottom, flush draw possible but you have overcards/blocker"), ("b", "Check — bottom pair is not good enough to bet")],
                    "b",
                ),
                _drill(
                    "Hand: Q♥ Q♦. Flop: K♠ 8♣ 3♥. Opponent checks. C-bet or check?",
                    [("a", "C-bet — protect your overpair and charge weak kings"), ("b", "Check — the K is an overcard, too dangerous")],
                    "a",
                ),
                _recap("## C-Bet Decision Checklist\n\n- **Top pair or better** on dry board → almost always c-bet\n- **Connected/wet board** with no equity → check back\n- **Overpair** with scary overcard → c-bet to protect and charge\n- **Bottom pair** on two-flush board → often check; limited value, high risk\n- Position is your friend: in-position c-bets succeed more often"),
            ],
        ),

        # --- Lesson 14: Flop Decision (micro_hand, 6 screens) ---
        _lesson(
            module_id=3,
            lesson_type="micro_hand",
            title="Flop Decision Practice",
            order_index=3,
            estimated_time_seconds=300,
            difficulty=3,
            skill_tags=["c_betting", "postflop", "bet_sizing"],
            screens=[
                _info("## Flop Decision Practice\n\nYou're about to face real postflop scenarios. Apply what you've learned about board texture, hand strength, and betting decisions.\n\nEach hand has one best action. Think before clicking."),
                _q(
                    "You raised BTN with A♠ Q♠. BB calls. Flop: Q♦ 7♣ 2♠.\n\nBB checks. You have top pair, top kicker on a dry board. Best action?",
                    [("a", "Bet 1/3 pot for thin value"), ("b", "Bet 2/3 pot — protect against backdoor draws"), ("c", "Check behind — no draws to charge"), ("d", "Check-raise if he bets")],
                    "a",
                ),
                _q(
                    "You raised CO with K♥ K♣. BTN calls. Flop: A♠ 9♦ 4♣.\n\nBTN checks. An ace hit the board. Best action?",
                    [("a", "Bet — you have an overpair"), ("b", "Check — the Ace likely hit your opponent; pot control"), ("c", "Fold — kings are no good here")],
                    "b",
                ),
                _q(
                    "You raised BTN with 8♠ 7♠. BB calls. Flop: 9♠ 6♣ 3♠.\n\nYou have a flush draw AND open-ended straight draw. BB bets 1/2 pot. Best action?",
                    [("a", "Fold — too speculative"), ("b", "Call — massive equity with 15 outs"), ("c", "Fold — your draws might not come in"), ("d", "Min-raise")],
                    "b",
                ),
                _q(
                    "You raised UTG with A♣ K♣. Three callers. Flop: 7♦ 5♠ 2♥.\n\nChecked to you. Multiway pot, total miss. Best action?",
                    [("a", "C-bet — you're the preflop raiser"), ("b", "Check — multiway c-bluffs rarely work with no equity"), ("c", "All-in to steal")],
                    "b",
                ),
                _recap("## Postflop Decision Framework\n\n1. **Did the flop hit your hand?** Strong/medium/none?\n2. **Does it hit your opponent's range?** (Low connected = yes; high dry = no)\n3. **How many opponents?** Multiway = less bluffing\n4. **Your position?** In position = more options\n\nBet for value or bluff. Never bet \"just because.\""),
            ],
        ),

        # --- Lesson 15: Board Texture Reading (concept, 8 screens) [NEW] ---
        _lesson(
            module_id=3,
            lesson_type="concept",
            title="Board Texture Reading",
            order_index=4,
            estimated_time_seconds=420,
            difficulty=3,
            skill_tags=["postflop", "c_betting"],
            screens=[
                _info("## Reading the Board\n\nBoard texture describes how **connected, wet, or dangerous** the flop is. Every strategic decision after the flop starts here.\n\nA player who reads boards well makes far fewer costly mistakes."),
                _info("## Dry Boards\n\nA **dry board** has no flush draws and no straight draws. Example: **A♠ 7♦ 2♣** (rainbow, disconnected).\n\nDry boards favor the **preflop aggressor** because:\n- The caller's range doesn't improve much\n- Few draws threaten your strong hands\n- C-bets work at a high rate\n\n**Strategy:** Bet frequently, sized small (1/3 pot)."),
                _info("## Wet Boards\n\nA **wet board** has many draws. Example: **J♠ T♠ 9♦**.\n\n- Flush draws, straight draws, and combo draws are possible\n- Multiple players likely have strong equity\n- The caller's range improves frequently\n\n**Strategy:** C-bet large when you do bet. Check back more often with marginal hands. Protect strong hands aggressively."),
                _info("## Semi-Wet Boards\n\nExample: **K♠ Q♦ 8♣** — a Broadway board with some draws.\n\n- One straight draw possible\n- No immediate flush draw\n- Opponent has many pairs and pair+draw combinations\n\n**Strategy:** Bet medium (1/2 pot) with strong hands. Check back marginal holdings. Good for balanced ranges."),
                _info("## Paired Boards\n\nExample: **A♠ A♦ 7♣** — paired board.\n\n- A full house or trips are possible\n- Whichever player has the Ace has a massive range advantage\n- Bluffing increases in value for the player with more aces in their range\n\n**If you 3-bet preflop:** you have more aces → continue aggressively.\n**If you cold called:** be cautious when facing aggression on paired boards."),
                _q(
                    "Board: 2♠ 7♦ 9♣ (rainbow, disconnected). This board is best described as:",
                    [("a", "Wet — many draws available"), ("b", "Dry — few draws, favors the preflop raiser"), ("c", "Semi-wet — moderate texture")],
                    "b",
                ),
                _q(
                    "Board: 8♠ 7♠ 6♦. You raised preflop and the caller checks. What's the correct approach?",
                    [("a", "C-bet any two cards — you're the raiser"), ("b", "Bet large with strong hands; check marginal hands — board hits caller's range"), ("c", "Always check — connected boards are too dangerous to bet")],
                    "b",
                ),
                _recap("## Board Texture Summary\n\n| Texture | Example | C-bet freq | C-bet size |\n|---|---|---|---|\n| Dry | A 7 2 rainbow | High | Small (1/3) |\n| Semi-wet | K Q 8 | Medium | Medium (1/2) |\n| Wet | J T 9 two-suit | Lower | Large (2/3+) |\n| Paired | A A 7 | Depends on range | Varies |\n\nRead the board before every postflop decision."),
            ],
        ),

        # --- Lesson 16: Bet Sizing Quiz (quiz, 6 screens) [NEW] ---
        _lesson(
            module_id=3,
            lesson_type="quiz",
            title="Bet Sizing Quiz",
            order_index=5,
            estimated_time_seconds=270,
            difficulty=2,
            skill_tags=["bet_sizing", "c_betting"],
            screens=[
                _q(
                    "Board: A♦ 7♣ 2♠ (dry, rainbow). You have top pair. Best c-bet size?",
                    [("a", "1/3 pot"), ("b", "1/2 pot"), ("c", "Full pot"), ("d", "Check")],
                    "a",
                ),
                _q(
                    "Board: K♠ Q♠ J♦ (wet, two-spade). You have top two pair. Best bet size?",
                    [("a", "1/3 pot — small to keep them in"), ("b", "2/3 to full pot — charge draws hard"), ("c", "Check-raise line")],
                    "b",
                ),
                _q(
                    "Standard preflop open-raise in a 6-max game ($1/$2). Best size?",
                    [("a", "$2 (1x BB — min raise)"), ("b", "$5–$6 (2.5x–3x BB)"), ("c", "$20 (10x BB)")],
                    "b",
                ),
                _q(
                    "You want to 3-bet in position. Villain raised to $6. Best 3-bet size?",
                    [("a", "$8 (barely more)"), ("b", "$18 (3x the raise)"), ("c", "$50 (too large)")],
                    "b",
                ),
                _q(
                    "You're bluffing on the river. Villain has checked. Pot is $100. What bluff size makes the most sense?",
                    [("a", "$10 — small bluff, low risk"), ("b", "$50–$75 — give opponent bad odds to call"), ("c", "$5 — just enough to bet")],
                    "b",
                ),
                _recap("## Bet Sizing Quick Rules\n\n- Dry board value = 1/3 pot\n- Wet board value/protection = 2/3+ pot\n- Preflop open = 2.5–3x BB\n- 3-bet in position = 3x raise; out of position = 4x\n- Bluffs must be large enough to deny opponent profitable odds"),
            ],
        ),

        # ===================================================================
        # MODULE 4: Counting Outs
        # ===================================================================

        # --- Lesson 17: Counting Your Outs (concept, 8 screens) [NEW] ---
        _lesson(
            module_id=4,
            lesson_type="concept",
            title="Counting Your Outs",
            order_index=1,
            estimated_time_seconds=480,
            difficulty=2,
            skill_tags=["pot_odds", "hand_rankings"],
            screens=[
                _info("## What Is an Out?\n\nAn **out** is a card that would improve your hand to likely the best hand.\n\nKnowing your outs is step one of every pot-odds calculation. Once you know your outs, you can estimate your equity (winning probability) and decide if a call is profitable."),
                _info("## The Most Common Draws\n\n- **Flush draw** (4 cards to a flush): **9 outs**\n  *(13 cards per suit − 4 you see = 9 remaining)*\n\n- **Open-ended straight draw** (4 cards in sequence): **8 outs**\n  *(e.g., 6 7 8 9 → any 5 or T = 4+4=8)*\n\n- **Gutshot straight draw** (missing a middle card): **4 outs**\n  *(e.g., 6 8 9 T → only 7 completes it = 4 cards)*\n\n- **Overcards** (2 overcards to board): **6 outs**\n  *(each card has 3 remaining in the deck = 3+3=6)*"),
                _info("## Combo Draws\n\nSometimes you have multiple draws at once:\n\n**Flush draw + open-ended straight draw = 15 outs**\n*(9 flush outs + 8 straight outs − 2 cards that make both = 15)*\n\nA 15-out combo draw is a massive favorite over most made hands. You should often **raise** for value with this hand rather than just call."),
                _info("## The Rule of 2 and 4\n\nOnce you know your outs, estimate equity with this shortcut:\n\n- **On the flop** (two cards to come): outs × **4** ≈ equity %\n- **On the turn** (one card to come): outs × **2** ≈ equity %\n\n**Examples:**\n- Flush draw (9 outs) on flop: 9 × 4 = **36%** equity\n- Flush draw on turn: 9 × 2 = **18%** equity\n- Gutshot (4 outs) on turn: 4 × 2 = **8%** equity"),
                _info("## Clean vs Dirty Outs\n\nNot all outs are equal.\n\n**Clean outs** unambiguously give you the best hand.\n\n**Dirty outs** may make your hand but also complete your opponent's better hand.\n\n**Example:** You have J♠ T♠ on a board of 9♠ 8♣ 2♠. An 8 gives you a straight but also pairs the board — your opponent might have a full house. Discount dirty outs when counting."),
                _q(
                    "You hold K♠ Q♠. Board: A♠ 7♠ 2♣. How many flush outs do you have?",
                    [("a", "4"), ("b", "9"), ("c", "13"), ("d", "8")],
                    "b",
                ),
                _q(
                    "You hold 8♦ 7♦. Board: 9♣ 6♠ 2♥ on the turn (one card to come). Open-ended straight draw. Estimated equity using rule of 2?",
                    [("a", "32% (8 × 4)"), ("b", "16% (8 × 2)"), ("c", "8% (4 × 2)"), ("d", "36%")],
                    "b",
                ),
                _recap("## Outs and Equity — Quick Reference\n\n| Draw | Outs | Equity (flop) | Equity (turn) |\n|---|---|---|---|\n| Flush draw | 9 | ~36% | ~18% |\n| Open-ended straight | 8 | ~32% | ~16% |\n| Gutshot | 4 | ~16% | ~8% |\n| Overcards | 6 | ~24% | ~12% |\n| Flush + OESD | 15 | ~54% | ~30% |\n\n**Rule:** Outs × 4 on flop. Outs × 2 on turn."),
            ],
        ),

        # --- Lesson 18: Out Counting Quiz (quiz, 6 screens) [NEW] ---
        _lesson(
            module_id=4,
            lesson_type="quiz",
            title="Out Counting Quiz",
            order_index=2,
            estimated_time_seconds=270,
            difficulty=2,
            skill_tags=["pot_odds"],
            screens=[
                _q(
                    "You hold 7♣ 6♣. Board: 8♠ 5♦ K♣. How many outs for the straight?",
                    [("a", "4 (gutshot)"), ("b", "8 (open-ended)"), ("c", "9 (flush draw)"), ("d", "13")],
                    "b",
                ),
                _q(
                    "Pot is $120. Villain bets $40. You have a gutshot (4 outs, one card to come). Should you call?",
                    [("a", "Yes — 4 outs is enough"), ("b", "No — equity (~8%) is much lower than pot odds (~25%)"), ("c", "Only with implied odds")],
                    "b",
                ),
                _q(
                    "You have a flush draw (9 outs) on the flop. Using the rule of 4, your equity is approximately?",
                    [("a", "18%"), ("b", "36%"), ("c", "9%"), ("d", "50%")],
                    "b",
                ),
                _q(
                    "You hold J♠ T♠ on a board of Q♠ 9♦ 3♠. What type of draw do you have?",
                    [("a", "Flush draw only — 9 outs"), ("b", "Open-ended straight draw only — 8 outs"), ("c", "Flush draw + gutshot — about 12 outs"), ("d", "Flush draw + open-ended straight — about 15 outs")],
                    "d",
                ),
                _q(
                    "What does it mean to have a 'dirty out'?",
                    [("a", "A card that completes your draw but also helps your opponent"), ("b", "A card that's been folded already"), ("c", "An out that also gives you a flush")],
                    "a",
                ),
                _recap("## Out Counting Summary\n\n- Flush draw = 9 outs\n- OESD = 8 outs\n- Gutshot = 4 outs\n- Overcards = 6 outs\n- Combo draw = up to 15 outs\n\nRule of 4 (flop), Rule of 2 (turn). Discount dirty outs. Compare equity to pot odds before calling."),
            ],
        ),

        # ===================================================================
        # MODULE 5: Mental Game
        # ===================================================================

        # --- Lesson 19: Preflop Ranges Intro (concept, 8 screens) [NEW] ---
        _lesson(
            module_id=5,
            lesson_type="concept",
            title="Preflop Ranges Intro",
            order_index=1,
            estimated_time_seconds=480,
            difficulty=3,
            skill_tags=["hand_selection", "position"],
            screens=[
                _info("## Think in Ranges, Not Hands\n\nBeginners ask: *What hand does my opponent have?*\n\nGood players ask: *What range of hands could my opponent have?*\n\nA **range** is the entire set of hands your opponent might hold given their actions. Thinking in ranges makes you a dramatically better player."),
                _info("## What Defines a Range?\n\nYour opponent's range is shaped by:\n\n1. **Position** — UTG raises a tighter range than BTN\n2. **Action** — Raise, call, limp, 3-bet all mean different things\n3. **History** — Prior bets narrow their likely hands\n4. **Player type** — Tight/aggressive, loose/passive, etc.\n\nEvery time they act, their range narrows."),
                _info("## Typical UTG Opening Range (6-max)\n\nA solid UTG opening range includes roughly the top 15% of hands:\n\n- Pairs: AA–66\n- Suited aces: AKs, AQs, AJs, ATs, A9s\n- Broadway: AKo, AQo, KQs, KJs\n- Suited connectors: JTs, T9s\n\nThis is roughly **150 hand combos** out of a possible 1326. Playing wider from UTG loses money over time."),
                _info("## Typical BTN Opening Range (6-max)\n\nThe Button can profitably open around **45–55%** of hands:\n\n- All pairs\n- All aces\n- King-x suited, Queen-x suited\n- Most Broadway combinations\n- Suited connectors and suited one-gappers\n- Many offsuit connectors\n\nThe wide BTN range works because **positional advantage compensates** for weaker holdings."),
                _info("## 3-Bet Ranges\n\nA **3-bet** is a re-raise before the flop. 3-bet ranges should be:\n\n- **Polarized:** Strong hands (AA, KK, QQ, AK) AND bluffs (weak suited aces, suited connectors)\n- **NOT linear** (not just the next tier of hands)\n\nWhy polarized? With very strong hands, you want to build the pot. With bluffs, you block calling combos and have good fold equity. Medium-strength hands play better as calls."),
                _q(
                    "UTG raises. What does this tell you about their likely hand range?",
                    [("a", "They have any two cards — players bluff UTG often"), ("b", "They have a strong, tight range — UTG is early position"), ("c", "They are probably on a flush draw")],
                    "b",
                ),
                _q(
                    "The BTN 3-bets your CO raise. What should you consider about their range?",
                    [("a", "They always have Aces or Kings"), ("b", "They have a polarized range — strong hands and bluffs"), ("c", "They have a linear range of the top 15% of hands")],
                    "b",
                ),
                _recap("## Range Thinking Summary\n\n- Every player has a **range**, not a single hand\n- Ranges narrow as the hand progresses\n- UTG = tight range (~15%); BTN = wide range (~45–55%)\n- 3-bet with **polarized** ranges — strong hands and bluffs\n- Thinking in ranges prevents exploitable patterns"),
            ],
        ),

        # --- Lesson 20: Discipline and Bankroll (concept, 7 screens) [NEW] ---
        _lesson(
            module_id=5,
            lesson_type="concept",
            title="Discipline and Bankroll",
            order_index=2,
            estimated_time_seconds=360,
            difficulty=1,
            skill_tags=["discipline"],
            screens=[
                _info("## The Game Off the Table\n\nMost poker losses aren't caused by bad luck — they're caused by bad **discipline**.\n\n- Playing at stakes too high\n- Chasing losses (going on tilt)\n- Playing too long when tired\n- Sitting in bad games\n\nThis lesson is about building the habits that protect your edge."),
                _info("## Bankroll Management Basics\n\nYour **bankroll** is the money you've set aside specifically for poker.\n\n**General guidelines for home games / low stakes:**\n\n- Cash games: have at least **20–25 buy-ins** for your stake\n- Tournaments: have at least **50–100 buy-ins**\n- Never play with money you can't afford to lose\n\nThese numbers account for natural variance. Even winning players have losing runs."),
                _info("## Move Down, Not Up\n\nThe hardest discipline decision: moving **down in stakes** after losses.\n\n- If you've lost 5 buy-ins at a stake, move down\n- Rebuilding your bankroll at a lower stake is not failure — it's smart\n- Moving up too fast is one of the most common reasons good players go broke\n\n**Rule:** Let your bankroll dictate your stakes, not your ego."),
                _info("## Tilt Recognition\n\nTilt is an emotional state where bad beats or frustration cause you to make poor decisions.\n\nSigns of tilt:\n- Calling raises you'd normally fold\n- Making large bluffs without good reason\n- Feeling angry or frustrated at the table\n- Chasing losses with bigger bets\n\n**The only cure:** Take a break. Leave the table. Return when calm."),
                _q(
                    "You're playing $1/$2 cash games. What's the minimum bankroll you should have dedicated to this stake?",
                    [("a", "$40 (2 buy-ins)"), ("b", "$400–$500 (20–25 buy-ins)"), ("c", "$2,000 (100 buy-ins)")],
                    "b",
                ),
                _q(
                    "You've lost 4 buy-ins in one session. What's the most disciplined response?",
                    [("a", "Double your buy-in and try to win it back"), ("b", "Stop playing, evaluate what went wrong, consider moving down"), ("c", "Keep playing — variance always evens out")],
                    "b",
                ),
                _recap("## Discipline Rules\n\n1. **20–25 buy-ins** minimum for your stake\n2. **Move down** after significant losses — never chase\n3. **Quit when on tilt** — emotional decisions are expensive\n4. **Only play with money set aside for poker**\n5. The best bet you can make is taking care of your bankroll"),
            ],
        ),

    ]  # end lessons list

    db.add_all(lessons)
    db.flush()

    # -----------------------------------------------------------------------
    # SCENARIOS (35 total — covering all major skill tags)
    # -----------------------------------------------------------------------

    def _scen(module_id, skill_tag, difficulty, prompt, game_state, hero_cards,
              board, street, villain_archetype, choices, correct_choice_id,
              acceptable_choice_ids, explanation, rule_of_thumb):
        return Scenario(
            module_id=module_id,
            skill_tag=skill_tag,
            difficulty=difficulty,
            scenario_json={
                "prompt": prompt,
                "game_state": game_state,
                "hero_cards": hero_cards,
                "board": board,
                "street": street,
                "villain_archetype": villain_archetype,
                "choices": [{"id": c[0], "label": c[1]} for c in choices],
                "evaluation": {
                    "correct_choice_id": correct_choice_id,
                    "acceptable_choice_ids": acceptable_choice_ids,
                },
                "explanation": explanation,
                "rule_of_thumb": rule_of_thumb,
            },
        )

    scenarios = [

        # --- HAND RANKINGS ---
        _scen(1, "hand_rankings", 1,
              "You hold A♠ K♣. Board: A♦ A♥ K♠ 7♣ 2♦. What is your best hand?",
              {"pot": 100, "stack": 400}, ["A♠", "K♣"], ["A♦", "A♥", "K♠", "7♣", "2♦"], "river", None,
              [("a", "Full House — Aces full of Kings"), ("b", "Three of a Kind — Aces"), ("c", "Two Pair — Aces and Kings")],
              "a", [], "You hold A A A K K — a full house. Aces full of Kings is a monster hand.",
              "Count your hole cards plus the board to find your best 5-card hand."),

        _scen(1, "hand_rankings", 1,
              "You hold 8♠ 8♣. Board: 8♦ 8♥ 3♠ 7♣ 2♦. What do you have?",
              {"pot": 80, "stack": 400}, ["8♠", "8♣"], ["8♦", "8♥", "3♠", "7♣", "2♦"], "river", None,
              [("a", "Full House"), ("b", "Four of a Kind"), ("c", "Straight Flush")],
              "b", [], "You hold 8 8 8 8 — four of a kind. With quad eights you have an extremely strong hand.",
              "Four of a kind ranks 3rd overall, behind only straight flush and royal flush."),

        # --- POSITION ---
        _scen(1, "position", 1,
              "You're on the Button. The action folds to you. You hold K♦ 9♦. Blinds are 1/2. What do you do?",
              {"pot": 3, "stack": 200, "position": "BTN"}, ["K♦", "9♦"], [], "preflop", None,
              [("a", "Fold — K9 is too weak"), ("b", "Raise to 6 — good hand in best position"), ("c", "Limp to 2 — see a cheap flop")],
              "b", [], "K9 suited on the Button is a profitable open. You act last postflop, giving you a major advantage. Raise to build the pot.",
              "Steal the blinds frequently from the Button. Your positional advantage outweighs a marginal hand."),

        _scen(1, "position", 1,
              "You're in the Small Blind. Everyone folds to you. You hold Q♠ 7♦. What do you do?",
              {"pot": 3, "stack": 200, "position": "SB"}, ["Q♠", "7♦"], [], "preflop", None,
              [("a", "Raise — heads up against the BB is fine"), ("b", "Fold — Q7o is too weak out of position"), ("c", "Limp — complete the blind cheaply")],
              "b", [], "Q7o from the SB means you'll play the rest of the hand out of position. The hand is too weak to justify the positional disadvantage.",
              "Fold marginal hands from the SB. The positional penalty is severe."),

        _scen(1, "position", 2,
              "UTG raises to 6 ($1/2 game). You're in the BB with J♠ T♠. Should you call?",
              {"pot": 9, "stack": 200, "position": "BB"}, ["J♠", "T♠"], [], "preflop", "Tight player",
              [("a", "Call — JTs is a good hand and you only need 4 more to close"), ("b", "Fold — UTG's range is too tight"), ("c", "3-bet squeeze")],
              "a", ["c"], "JTs has great multiway potential — straights, flushes, strong pairs. The price is right and the BB closes the action.",
              "Suited connectors in the BB against one raiser are a solid call when the price is right."),

        # --- POT ODDS ---
        _scen(1, "pot_odds", 1,
              "Pot: $80. Villain bets $20. You have a flush draw (9 outs, one card to come). Do you call?",
              {"pot": 80, "stack": 300}, ["K♠", "Q♠"], ["A♠", "7♦", "3♣", "J♥"], "turn", "Passive",
              [("a", "Call — 18% equity meets the 20% pot odds needed"), ("b", "Fold — flush draws never hit"), ("c", "Raise — push equity")],
              "a", [], "Pot odds: 20/(80+20) = 20%. Equity: 9×2 = 18%. Close — implied odds justify a call since you'll win more when you hit.",
              "When pot odds and equity are close, implied odds tip the decision toward calling."),

        _scen(1, "pot_odds", 2,
              "Pot: $100. Villain bets $100. You have a gutshot (4 outs, one card to come). Do you call?",
              {"pot": 100, "stack": 300}, ["J♥", "9♠"], ["A♦", "T♣", "3♠", "7♥"], "turn", "Aggressive",
              [("a", "Call — any draw is worth calling"), ("b", "Fold — 8% equity vs 50% pot odds is a clear fold"), ("c", "Raise all-in")],
              "b", [], "Pot odds: 100/(100+100) = 50%. Equity: 4×2 = 8%. You need 50% equity to call but only have 8%. Massive fold.",
              "Never call a gutshot for pot-sized bets on the turn without massive implied odds."),

        _scen(1, "pot_odds", 2,
              "Pot: $60. Villain bets $20. You're on the flop with an open-ended straight draw (8 outs). Do you call?",
              {"pot": 60, "stack": 250}, ["9♠", "8♣"], ["T♦", "7♥", "2♠"], "flop", "Passive",
              [("a", "Call — 32% equity exceeds the 25% pot odds"), ("b", "Fold — straight draws are unreliable"), ("c", "Raise — you have a draw")],
              "a", ["c"], "Pot odds: 20/80 = 25%. Equity: 8×4 = 32%. With two cards to come and equity exceeding pot odds, this is a comfortable call.",
              "Open-ended straight draws on the flop almost always have the equity to call reasonable bets."),

        # --- HAND SELECTION ---
        _scen(2, "hand_selection", 1,
              "You're UTG in a 6-max game. You hold 7♦ 5♦. What should you do?",
              {"pot": 3, "stack": 200, "position": "UTG"}, ["7♦", "5♦"], [], "preflop", None,
              [("a", "Fold — too speculative from early position"), ("b", "Raise — suited cards are always profitable"), ("c", "Limp")],
              "a", [], "75 suited is a speculative hand that needs position and multiway pots to profit. UTG is the worst position to play it from.",
              "Fold speculative hands from UTG. They need position to realize their potential."),

        _scen(2, "hand_selection", 1,
              "You're BTN in a 6-max game. Action folds to you. You hold A♣ 3♣. What do you do?",
              {"pot": 3, "stack": 200, "position": "BTN"}, ["A♣", "3♣"], [], "preflop", None,
              [("a", "Fold — weak ace"), ("b", "Raise — suited ace with position is profitable"), ("c", "Limp")],
              "b", [], "A3 suited on the Button plays well in position. You can flop the nut flush draw, a pair with a nut kicker, or make strong nut flush combinations.",
              "Suited aces from late position are worth raising. The nut flush draw potential is valuable."),

        _scen(2, "hand_selection", 2,
              "CO opens. BTN calls. You're in the SB with A♠ J♠. What do you do?",
              {"pot": 9, "stack": 200, "position": "SB"}, ["A♠", "J♠"], [], "preflop", "Mixed",
              [("a", "Call — AJs is too good to fold"), ("b", "3-bet — punish multi-way pots with a strong hand"), ("c", "Fold — tough spot out of position")],
              "b", ["c"], "AJs is a strong 3-bet hand from the SB. Squeezing isolates one player and puts you in a heads-up pot with a strong hand.",
              "3-bet strong hands from the blinds to avoid playing multiway pots out of position."),

        # --- C-BETTING ---
        _scen(3, "c_betting", 1,
              "You raised BTN with A♥ K♦. BB called. Flop: A♣ 7♠ 2♦. BB checks. What do you do?",
              {"pot": 12, "stack": 188}, ["A♥", "K♦"], ["A♣", "7♠", "2♦"], "flop", "Passive",
              [("a", "C-bet 1/3 pot — top pair, top kicker on a dry board"), ("b", "Check behind — pot control with TPTK"), ("c", "C-bet full pot — protect the hand")],
              "a", [], "Dry board, top pair top kicker. Small c-bet extracts value from draws and weaker pairs. No need to bet large with no significant draws.",
              "Bet small on dry boards. Your strong hand dominates, and you don't need to charge draws that don't exist."),

        _scen(3, "c_betting", 2,
              "You raised CO with K♠ K♣. BTN calls. Flop: A♦ 8♣ 3♥. BTN checks to you. What do you do?",
              {"pot": 14, "stack": 186}, ["K♠", "K♣"], ["A♦", "8♣", "3♥"], "flop", "Loose-passive",
              [("a", "C-bet — you're the preflop raiser"), ("b", "Check — the Ace hurts your hand; pot control"), ("c", "Bet large — protect kings")],
              "b", [], "The Ace likely hit the BB's calling range. Your kings are now an underpair to a likely made hand. Checking is the right play to control the pot and see a free card.",
              "When an overcard hits and you have an overpair, pot control by checking is often correct."),

        _scen(3, "c_betting", 2,
              "You raised BTN with Q♥ J♥. BB calls. Flop: 9♠ 8♣ 7♦. BB checks. What do you do?",
              {"pot": 12, "stack": 188}, ["Q♥", "J♥"], ["9♠", "8♣", "7♦"], "flop", "Passive",
              [("a", "C-bet — you have an overpair"), ("b", "Check — this board hits the BB's range hard; Q-high has limited equity"), ("c", "Bet large to represent a set")],
              "b", [], "A 9-8-7 board is one of the worst for the preflop raiser. The caller's range includes many two-pair hands, sets, and straights. Check back with air.",
              "Don't c-bet connected boards with nothing. The caller's range hits these flops harder."),

        # --- POSTFLOP ---
        _scen(3, "postflop", 2,
              "You hold T♠ T♦ on a board of T♣ 5♥ 2♦. Villain bets 3/4 pot. What do you do?",
              {"pot": 80, "stack": 300}, ["T♠", "T♦"], ["T♣", "5♥", "2♦"], "flop", "Aggressive",
              [("a", "Call — slowplay top set"), ("b", "Raise — build the pot with top set on a dry board"), ("c", "Fold — they might have a set")],
              "b", ["a"], "Top set on a dry board. Raising builds the pot and protects against runners. Calling is acceptable but raising extracts more value.",
              "Top set on dry boards is often a raise/re-raise situation. Get value now."),

        _scen(3, "postflop", 3,
              "River: You hold A♣ K♣ on A♦ K♠ 8♥ 2♣ 5♦. Villain checks. Pot: $200. What's your action?",
              {"pot": 200, "stack": 300}, ["A♣", "K♣"], ["A♦", "K♠", "8♥", "2♣", "5♦"], "river", "Passive-calling",
              [("a", "Check — don't risk a check-raise"), ("b", "Bet 2/3 pot — value bet top two pair on a blank river"), ("c", "Bet full pot")],
              "b", [], "Two pair (aces and kings) is an excellent value hand. Against a passive caller, bet 2/3 pot to extract value from worse aces and sets.",
              "Bet for value on the river with strong hands against calling stations. Don't let them see a free showdown."),

        # --- VALUE BETTING ---
        _scen(2, "value_betting", 2,
              "River: Board A♠ K♦ 7♣ 2♥ 9♠. You hold A♥ Q♦ (top pair). Villain checks. Pot: $120. What do you do?",
              {"pot": 120, "stack": 280}, ["A♥", "Q♦"], ["A♠", "K♦", "7♣", "2♥", "9♠"], "river", "Passive",
              [("a", "Check — scared of a better ace"), ("b", "Bet 1/3 pot for thin value — you beat weaker aces and kings"), ("c", "Bet full pot")],
              "b", [], "Top pair top kicker on a dry board against a passive player. Bet small to extract value from worse aces, weak kings, and busted draws.",
              "Thin value bets with top pair on dry boards against passive opponents are profitable long term."),

        _scen(2, "value_betting", 3,
              "River: Board K♦ K♠ 7♣ 7♥ Q♦. You hold Q♣ Q♠ (full house, Queens full of Kings). Pot: $200. Villain bets $80. What do you do?",
              {"pot": 200, "stack": 400}, ["Q♣", "Q♠"], ["K♦", "K♠", "7♣", "7♥", "Q♦"], "river", "Aggressive",
              [("a", "Call — full house is strong"), ("b", "Raise — only KK beats you; extract max value"), ("c", "Fold — the board is paired")],
              "b", [], "Queens full of Kings is a monster. Only KK beats you and that's extremely unlikely given action. Raise to maximize value.",
              "When you're almost certainly ahead on the river, raise for maximum value."),

        # --- BLUFFING ---
        _scen(2, "bluffing", 2,
              "River: Board A♠ K♦ Q♣ J♠ 2♥. You hold 9♦ 8♦ (missed straight draw). Pot: $160. Villain checks. What do you do?",
              {"pot": 160, "stack": 300}, ["9♦", "8♦"], ["A♠", "K♦", "Q♣", "J♠", "2♥"], "river", "Tight",
              [("a", "Check — showdown is fine"), ("b", "Bet large — the board is scary for their value hands"), ("c", "Bet small to try to win")],
              "b", [], "This board is terrifying for top pair and two pair hands. A large bet on a four-Broadway board puts maximum pressure. Your opponent's checking range is mostly weak.",
              "Bluff large on boards that complete terrifying draws. Bet sizing is what makes bluffs profitable."),

        _scen(2, "bluffing", 3,
              "You 3-bet preflop. Flop: 7♦ 3♣ 2♥ (completely dry). Villain checks. You hold J♠ T♠. What do you do?",
              {"pot": 30, "stack": 270}, ["J♠", "T♠"], ["7♦", "3♣", "2♥"], "flop", "Weak-tight",
              [("a", "Check — you have no hand"), ("b", "Bet 1/3 pot — this board misses calling ranges and you have backdoor equity"), ("c", "Give up immediately")],
              "b", [], "A 3-bet range crushes a 7-3-2 board. Your opponent's calling range doesn't hit this well. A small c-bet wins the pot often enough to be profitable.",
              "C-bet dry boards as the 3-bettor. Your perceived range advantage is highest when the board doesn't connect."),

        # --- BET SIZING ---
        _scen(3, "bet_sizing", 1,
              "Flop: K♠ 7♦ 2♣ (dry). You have top pair (AK). Pot: $20. What's the correct bet size?",
              {"pot": 20, "stack": 280}, ["A♠", "K♣"], ["K♠", "7♦", "2♣"], "flop", "Passive",
              [("a", "$5 — about 1/4 pot"), ("b", "$7 — about 1/3 pot"), ("c", "$20 — full pot")],
              "b", ["a"], "On a dry board with top pair, a 1/3 pot bet extracts value efficiently. Larger sizes don't add much because there are few draws to charge.",
              "On dry boards, bet small. No draws = no need for large protection bets."),

        _scen(3, "bet_sizing", 2,
              "Flop: Q♠ J♠ T♣ (very wet). You have top set (QQ). Pot: $30. What's the correct bet size?",
              {"pot": 30, "stack": 270}, ["Q♦", "Q♣"], ["Q♠", "J♠", "T♣"], "flop", "Aggressive",
              [("a", "$10 — small, keep them in"), ("b", "$20 — 2/3 pot, charge draws hard"), ("c", "$30 — full pot protection")],
              "b", ["c"], "Top set on a wet board. Many draws threaten your hand. Bet 2/3 pot to charge flush draws and straight draws while extracting value.",
              "Bet large on wet boards when you have strong value. Protect and extract simultaneously."),

        _scen(3, "bet_sizing", 3,
              "River: Board J♦ 9♣ 5♠ 2♦ 8♥. You hold K♠ Q♣ (missed straight draw, no pair). Pot: $100. Villain checks. What bluff size makes sense?",
              {"pot": 100, "stack": 300}, ["K♠", "Q♣"], ["J♦", "9♣", "5♠", "2♦", "8♥"], "river", "Tight",
              [("a", "$15 — small blocker bet"), ("b", "$65 — ~2/3 pot to deny profitable calling odds"), ("c", "$100 — full pot jam")],
              "b", [], "A 2/3 pot bluff gives your opponent 33% pot odds. They need 33% equity to break even. On a blank river, most marginal hands fold to this sizing.",
              "Size bluffs at 2/3 pot or larger. Small bluffs give opponents too good a price to call."),

        # --- DISCIPLINE ---
        _scen(5, "discipline", 1,
              "You've lost 3 buy-ins in 2 hours. You're frustrated. A new seat opens at a higher-stakes table. What do you do?",
              {"pot": 0, "stack": 0}, [], [], None, None,
              [("a", "Move up — win it back faster"), ("b", "Stay at your current stake and reset mentally"), ("c", "Go home — never play when tilting")],
              "c", ["b"], "Chasing losses by moving up is one of the biggest bankroll killers. When tilting, the best play is always to stop playing.",
              "Tilt costs more than any bad beat. Stopping when you're emotionally compromised is always +EV."),

        _scen(5, "discipline", 2,
              "You're running well and have doubled your stack. A friend invites you to a game 4 stakes higher than your usual. What do you do?",
              {"pot": 0, "stack": 0}, [], [], None, None,
              [("a", "Go — you're hot right now"), ("b", "Decline — your bankroll isn't built for that stake"), ("c", "Play a few hands and see how it feels")],
              "b", [], "A hot streak doesn't change your edge at higher stakes. Your bankroll rules should govern your stake, not recent results.",
              "Bankroll discipline means sticking to your limits even when running well. Variance works both ways."),

        # --- RANGE ADVANTAGE ---
        _scen(5, "hand_selection", 3,
              "You 3-bet from the BB. Flop: A♠ K♦ Q♣. Villain checks. You hold 7♠ 7♦ (pocket sevens). What do you do?",
              {"pot": 45, "stack": 255}, ["7♠", "7♦"], ["A♠", "K♦", "Q♣"], "flop", "Tight",
              [("a", "C-bet — you 3-bet, so represent AK or AQ"), ("b", "Check — this board completely missed your hand"), ("c", "Fold — too dangerous")],
              "a", [], "As the 3-bettor, your range crushes A-K-Q. Your opponent is likely checking with weaker draws or pairs. A c-bet often takes this pot.",
              "Use your range advantage. When your 3-bet range hits the board harder, c-bet regardless of your actual hand."),

        # --- MICRO HAND SCENARIOS ---
        _scen(3, "postflop", 2,
              "You hold 6♠ 5♠. Flop: 8♠ 7♠ 9♦. Villain bets 2/3 pot. You have a combo draw (flush draw + straight draw). Action?",
              {"pot": 60, "stack": 250}, ["6♠", "5♠"], ["8♠", "7♠", "9♦"], "flop", "Aggressive",
              [("a", "Fold — too many bad cards could come"), ("b", "Call — massive equity with 15 outs (~54%)"), ("c", "Raise — get more money in with 54% equity")],
              "c", ["b"], "With a straight flush draw you have 15 clean outs and may be ahead already. Raising for value and fold equity is best.",
              "With 15+ outs you're often a favorite over a made hand. Raise for maximum value."),

        _scen(3, "postflop", 3,
              "River: You hold A♦ A♣ on A♥ K♠ 5♦ 2♣ J♠. You bet 3/4 pot, villain raises all-in. Pot is huge. What do you do?",
              {"pot": 400, "stack": 100}, ["A♦", "A♣"], ["A♥", "K♠", "5♦", "2♣", "J♠"], "river", "Tight-aggressive",
              [("a", "Fold — they must have a straight"), ("b", "Call — top set with only a one-card straight possible"), ("c", "Raise all-in over the top")],
              "b", [], "Top set (aces) is extremely strong. A Broadway straight needs both Q and T specifically. Most hands that raise here are bluffs or two pair.",
              "Don't fold strong hands based on fear. Top set on the river is almost always a call."),

        _scen(2, "3betting", 2,
              "UTG raises. You're CO with A♠ K♠. What do you do?",
              {"pot": 6, "stack": 200, "position": "CO"}, ["A♠", "K♠"], [], "preflop", "Tight-aggressive",
              [("a", "Call — just call with AKs"), ("b", "3-bet — AKs is a premium 3-bet hand"), ("c", "Fold — UTG is too strong")],
              "b", [], "AKs is a top 3-bet hand. You have excellent equity against UTG's range and you want to build a big pot with a premium holding.",
              "3-bet premium hands like AKs for value. Calling allows players behind to squeeze."),

        _scen(2, "3betting", 3,
              "BTN raises. You're in the BB with K♣ Q♦. The BTN is a loose-aggressive player. What do you do?",
              {"pot": 6, "stack": 200, "position": "BB"}, ["K♣", "Q♦"], [], "preflop", "Loose-aggressive",
              [("a", "Fold — KQo out of position is tough"), ("b", "Call — you have position... wait, you don't"), ("c", "3-bet — exploit the LAG's wide range by 3-betting KQ")],
              "c", ["a"], "Against a LAG BTN, KQo is a solid 3-bet. You widen your 3-bet range vs wide openers. Out of position you'd prefer a tighter range but KQ has good blocking and value.",
              "Widen your 3-bet range against loose BTN openers. KQo has enough equity to 3-bet profitably."),

        _scen(1, "hand_rankings", 2,
              "You hold K♥ K♦. Board: K♠ Q♣ J♠ T♠ 9♠. What's your best hand and is it likely the winner?",
              {"pot": 200, "stack": 200}, ["K♥", "K♦"], ["K♠", "Q♣", "J♠", "T♠", "9♠"], "river", "Aggressive",
              [("a", "Three Kings — strong, bet big"), ("b", "Full House — probably best"), ("c", "Be very careful — the board has a flush and a possible straight; your three Kings may not be best")],
              "c", [], "The board has four spades and a potential Broadway straight (A-K-Q-J-T or 9-K-Q-J-T). Any A♠ makes the Royal Flush. Proceed with extreme caution.",
              "Strong hands lose to the nuts. Read the whole board before betting — scary run-outs change everything."),

        _scen(3, "c_betting", 3,
              "You raised BTN with J♦ T♦. BB calls. Flop: J♠ 8♦ 4♦. You have top pair + flush draw. BB leads into you (donk bet, 1/2 pot). What do you do?",
              {"pot": 12, "stack": 188}, ["J♦", "T♦"], ["J♠", "8♦", "4♦"], "flop", "Aggressive",
              [("a", "Call — see what develops"), ("b", "Raise — top pair + nut flush draw is a monster hand in this spot"), ("c", "Fold — they're representing a strong hand")],
              "b", [], "Top pair + nut flush draw is 12–15 outs. This is a raising hand for value and semi-bluff. Get stacks in as a near coin flip or favorite.",
              "With top pair and a nut flush draw, always raise. You have too much equity to play passively."),

        _scen(5, "discipline", 3,
              "You're in a must-win situation and shove all-in as a 30% favorite. You lose. What is the correct mental response?",
              {"pot": 0, "stack": 0}, [], [], None, None,
              [("a", "Get angry — you deserved to win"), ("b", "Evaluate the decision only — if it was correct at 30%, it was the right play regardless of outcome"), ("c", "Swear off that type of play forever")],
              "b", [], "Results don't determine decision quality. If your equity justified the all-in, the decision was correct. Variance means you'll lose 70% of the time — that's expected.",
              "Judge decisions by the process, not the result. Good decisions sometimes lose. Bad decisions sometimes win. Stay process-focused."),

    ]

    db.add_all(scenarios)
    db.commit()
    print(f"Seeded {len([m1, m2, m3, m4, m5])} modules, {len(lessons)} lessons, {len(scenarios)} scenarios.")


if __name__ == "__main__":
    seed()
