TRACK_CATALOG = {
    "ai_career": {
        "label": "AI Career", "emoji": "🚀",
        "objective": "Land a GTM/commercial operator role at a frontier AI lab or agent scaleup",
        "milestone_1": "Positioning locked: CV reframed in enterprise/SaaS language, 1 public AI tool shipped",
        "milestone_2": "Active pipeline: 3+ target roles in interview process",
        "milestone_3": "Offer in hand or final-round at 2+ companies",
        "tasks": [
            {"label": "LinkedIn post", "detail": "Post on system-builder positioning", "frequency": "weekly", "url": None},
            {"label": "Apply / follow up on 1 target req", "frequency": "daily", "url": None},
            {"label": "Ship on public AI tool (Aeolus/GitHub)", "frequency": "weekly", "url": None},
        ],
    },
    "commerce": {
        "label": "Commerce (Sinemart)", "emoji": "💼",
        "objective": "Close brand group deals; grow the 30+ brand, 500+ creator revenue operation",
        "milestone_1": "2 brand group deals closed",
        "milestone_2": "Creator scoring tool live in production",
        "milestone_3": "Affiliate reactivation system driving measurable GMV lift",
        "tasks": [
            {"label": "Brand group deal follow-up", "frequency": "daily", "url": None},
            {"label": "Review creator performance dashboard", "frequency": "weekly", "url": None},
        ],
    },
    "investment": {
        "label": "Investment Portfolio", "emoji": "📊",
        "objective": "Protect runway, execute DCA plan, hit portfolio targets",
        "milestone_1": "Runway confirmed, DCA schedule automated",
        "milestone_2": "Portfolio rebalanced against stop rules",
        "milestone_3": "Quarterly review completed, thesis re-tested",
        "tasks": [
            {"label": "Check portfolio dashboard", "frequency": "daily", "url": None},
        ],
    },
    "fitness": {
        "label": "Fitness", "emoji": "🏋️",
        "objective": "UTR 4.0 singles baseline, body composition target hit",
        "milestone_1": "Physio assessment completed (hip/shoulder mobility)",
        "milestone_2": "Consistent training block, weight trending to target",
        "milestone_3": "UTR benchmark match played",
        "tasks": [
            {"label": "Morning stretch + strength", "frequency": "daily", "url": None},
            {"label": "Tennis / HIIT", "frequency": "daily", "url": None},
        ],
    },
    "stoic": {
        "label": "Stoic Practice", "emoji": "🧘",
        "objective": "Daily reflection practice, trigger awareness",
        "milestone_1": "30-day journaling streak", "milestone_2": "Trigger pattern identified and named",
        "milestone_3": "Demonstrated recovery from a real trigger event, logged",
        "tasks": [
            {"label": "Daily Stoic reading", "frequency": "daily", "url": "https://dailystoic.com"},
            {"label": "Journal entry", "frequency": "daily", "url": None},
        ],
    },
    "personal_growth": {
        "label": "Personal Growth", "emoji": "🌱",
        "objective": "Communication and identity stability under disruption",
        "milestone_1": "Baseline self-awareness log", "milestone_2": "Pattern-interrupt tested once",
        "milestone_3": "Routine held through a real disruption event",
        "tasks": [{"label": "Weekly reflection", "frequency": "weekly", "url": None}],
    },
    "mandarin": {
        "label": "Mandarin", "emoji": "🗣️",
        "objective": "Reach HSK 4+",
        "milestone_1": "HSK 3 vocabulary solid", "milestone_2": "HSK 4 mock test passed",
        "milestone_3": "Conversational fluency in a real business context",
        "tasks": [{"label": "Preply lesson", "frequency": "weekly", "url": "https://preply.com"}],
    },
    "jv_advisory": {
        "label": "JV Advisory", "emoji": "🤝",
        "objective": "Support wife's CN luxury brand JV strategy",
        "milestone_1": "Market entry thesis reviewed", "milestone_2": "First strategic recommendation shipped",
        "milestone_3": "JV milestone hit with your input attributed",
        "tasks": [{"label": "JV strategy check-in", "frequency": "weekly", "url": None}],
    },
}


def seed_tracks_for_user(supabase, user_id: str, track_keys: list[str]) -> None:
    """Insert tracks + their default tasks for a freshly onboarded user.
    Shared by the onboarding endpoint and the admin re-seed script so both
    always draw from the same catalog."""
    for order, key in enumerate(track_keys):
        catalog = TRACK_CATALOG.get(key)
        if not catalog:
            continue
        track = (
            supabase.table("tracks")
            .insert({
                "user_id": user_id,
                "track_key": key,
                "label": catalog["label"],
                "emoji": catalog["emoji"],
                "objective": catalog["objective"],
                "milestone_1": catalog["milestone_1"],
                "milestone_2": catalog["milestone_2"],
                "milestone_3": catalog["milestone_3"],
                "sort_order": order,
            })
            .execute()
        )
        track_id = track.data[0]["id"]
        tasks = [
            {
                "track_id": track_id,
                "label": t["label"],
                "detail": t.get("detail"),
                "url": t.get("url"),
                "frequency": t["frequency"],
                "sort_order": i,
            }
            for i, t in enumerate(catalog["tasks"])
        ]
        if tasks:
            supabase.table("tasks").insert(tasks).execute()
