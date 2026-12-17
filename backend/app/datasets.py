from __future__ import annotations

from typing import Any

from .models import WorkItemInput

_POSITIVE_TEMPLATES = [
    "Fast delivery and the {item} worked right out of the box.",
    "Really happy with the {item}, build quality feels solid and reliable.",
    "Customer support resolved my {item} question in under two minutes.",
    "Great value for the price, this {item} exceeded expectations.",
    "Clean interface, zero lag, and the {item} setup was effortless.",
    "Battery life on this {item} easily lasts through a full workday.",
    "The {item} update noticeably improved speed and stability.",
    "Highly recommend this {item} to anyone needing dependable results.",
    "Smooth onboarding experience and clear docs for the {item}.",
    "Everything about this {item} feels thoughtfully engineered.",
]

_NEGATIVE_TEMPLATES = [
    "The {item} crashed twice within five minutes of opening it.",
    "Terrible experience with the {item}, completely unresponsive after update.",
    "Support never replied to my {item} ticket after waiting four days.",
    "Overpriced for what you get and the {item} feels flimsy.",
    "Setup for the {item} failed repeatedly with cryptic errors.",
    "Constant disconnects and sluggish performance on this {item}.",
    "Refund was delayed and the {item} stopped charging altogether.",
    "Documentation for the {item} is outdated and missing key steps.",
    "Very disappointed with the {item}, freezes whenever load increases.",
    "Would not recommend this {item} until major bugs are fixed.",
]

_NOUNS = [
    "laptop dock", "mobile app", "cloud sync", "keyboard", "dashboard",
    "router", "headset", "export tool", "checkout flow", "compiler",
    "monitor stand", "webcam",
]

_TICKET_TEMPLATES: list[tuple[str, str]] = [
    ("I was charged twice on my monthly invoice #{n} and need a refund.", "billing"),
    ("Can you update the VAT ID and billing email on our team plan?", "billing"),
    ("Our card payment declined even though the bank approved the charge.", "billing"),
    ("Please switch our subscription #{n} from annual back to monthly.", "billing"),
    ("App freezes with a blank white screen when exporting CSV row #{n}.", "bug"),
    ("WebSocket disconnects with error 1006 every time upload #{n} exceeds 5MB.", "bug"),
    ("Clicking Save on profile settings throws HTTP 500 on Safari #{n}.", "bug"),
    ("Dark mode contrast makes table headers unreadable on page #{n}.", "bug"),
    ("Could you add keyboard shortcuts for jumping between workspace tabs #{n}?", "feature"),
    ("Would love Slack webhook notifications when batch job #{n} finishes.", "feature"),
    ("Please support JSONL streaming uploads directly from the CLI (#{n}).", "feature"),
    ("Allow filtering analytics charts by date range and worker backend #{n}.", "feature"),
    ("Locked out of my account #{n} after rotating my 2FA authenticator phone.", "account"),
    ("Need to transfer workspace ownership for org #{n} to a teammate.", "account"),
    ("SSO login redirects in a loop for domain user #{n}.", "account"),
    ("How do I revoke an old API token created under account #{n}?", "account"),
]


def _build_sentiment_120() -> list[WorkItemInput]:
    items: list[WorkItemInput] = []
    idx = 1
    for noun in _NOUNS:
        for i in range(5):
            pos_text = _POSITIVE_TEMPLATES[(idx + i) % len(_POSITIVE_TEMPLATES)].format(item=noun)
            items.append(WorkItemInput(id=f"sent_{idx:03d}", text=pos_text, label="POSITIVE"))
            idx += 1
            neg_text = _NEGATIVE_TEMPLATES[(idx + i) % len(_NEGATIVE_TEMPLATES)].format(item=noun)
            items.append(WorkItemInput(id=f"sent_{idx:03d}", text=neg_text, label="NEGATIVE"))
            idx += 1
    return items


def _build_tickets_120() -> list[WorkItemInput]:
    items: list[WorkItemInput] = []
    for i in range(120):
        tmpl, label = _TICKET_TEMPLATES[i % len(_TICKET_TEMPLATES)]
        items.append(
            WorkItemInput(
                id=f"tkt_{i + 1:03d}",
                text=tmpl.format(n=100 + i),
                label=label,
            )
        )
    return items


DATASETS: dict[str, dict[str, Any]] = {
    "sentiment-120": {
        "id": "sentiment-120",
        "name": "Product & Service Sentiment (120 items)",
        "description": "120 balanced POSITIVE / NEGATIVE short reviews (ideal for SST-2 text-classification).",
        "labels": ["POSITIVE", "NEGATIVE"],
        "builder": _build_sentiment_120,
    },
    "support-tickets-120": {
        "id": "support-tickets-120",
        "name": "Support Ticket Triage (120 items)",
        "description": "120 labelled tickets across billing, bug, feature, account (ideal for zero-shot or text-generation).",
        "labels": ["billing", "bug", "feature", "account"],
        "builder": _build_tickets_120,
    },
}


def list_datasets() -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for ds in DATASETS.values():
        items = ds["builder"]()
        out.append(
            {
                "id": ds["id"],
                "name": ds["name"],
                "description": ds["description"],
                "labels": ds["labels"],
                "count": len(items),
            }
        )
    return out


def get_dataset_items(dataset_id: str) -> list[WorkItemInput]:
    ds = DATASETS.get(dataset_id)
    if not ds:
        raise KeyError(f"Dataset '{dataset_id}' not found")
    return ds["builder"]()
