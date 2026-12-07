#!/usr/bin/env python3
"""Build the staging dispatch from the two scanned-and-pushed image manifests."""

import argparse
import json
import re
from pathlib import Path


def load_manifests(directory):
    manifests = {}
    for component in ("frontend", "backend"):
        candidates = []
        for path in directory.glob(f"staging-candidate-{component}-*/{component}.json"):
            attempt = path.parent.name.rsplit("-", 1)[-1]
            if attempt.isdigit():
                candidates.append((int(attempt), path))
        if not candidates:
            raise ValueError(f"no published {component} candidate artifact found")
        manifests[component] = json.loads(max(candidates)[1].read_text())
    return manifests


def create_payload(manifests, revision):
    if not isinstance(revision, str) or not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("candidate revision must be a full lowercase commit SHA")

    payload = {
        "app_revision": revision,
        "startup_writer_service": "backend-startup-writer",
        "serving_backend_service": "backend",
        "serving_startup_writer": "false",
    }
    for component in ("frontend", "backend"):
        manifest = manifests.get(component)
        if not isinstance(manifest, dict) or manifest.get("source_revision") != revision:
            raise ValueError(f"{component} manifest is missing or belongs to another commit")
        image = manifest.get("image_ref")
        pattern = rf"ghcr\.io/openpredictionmarkets/socialpredict-{component}@sha256:[0-9a-f]{{64}}"
        if not isinstance(image, str) or not re.fullmatch(pattern, image):
            raise ValueError(f"{component} must identify its expected repository by digest")
        payload[f"{component}_image"] = image
    return payload


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--directory", required=True, type=Path)
    args = parser.parse_args()
    try:
        manifests = load_manifests(args.directory)
        payload = create_payload(manifests, args.revision)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps(payload, separators=(",", ":")))


if __name__ == "__main__":
    main()
