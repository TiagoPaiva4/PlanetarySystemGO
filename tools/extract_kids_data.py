"""Gera webview_kids/data/planets.json e as texturas a partir do JSON antigo.

Uso: python3 tools/extract_kids_data.py <caminho>/SystemDataX1.json .
As perguntas são copiadas sem alterações.
"""
import base64
import io
import json
import sys
from pathlib import Path

from PIL import Image

BODIES = [
    # id, size (m), color, fact (frase do Astro, <= 12 palavras)
    ("sol", 0.8, "#ffb703", "Sou uma estrela! A minha luz chega à Terra em 8 minutos."),
    ("mercurio", 0.28, "#9e9e9e", "Sou o planeta mais pequeno e o mais perto do Sol."),
    ("venus", 0.4, "#e9c46a", "Sou o planeta mais quente, mesmo não sendo o mais perto!"),
    ("terra", 0.4, "#2a9df4", "Sou o único planeta onde sabemos que existe vida!"),
    ("marte", 0.32, "#e76f51", "Chamam-me Planeta Vermelho por causa da ferrugem no meu chão."),
    ("jupiter", 0.6, "#d4a373", "Sou o maior planeta! Cabem mais de mil Terras dentro de mim."),
    ("saturno", 0.55, "#f4d58d", "Os meus anéis são feitos de gelo e pedrinhas."),
    ("urano", 0.45, "#8ecae6", "Rodo deitado de lado, como uma bola a rebolar!"),
    ("neptuno", 0.45, "#4361ee", "Tenho os ventos mais fortes de todo o Sistema Solar."),
]


def main(src: str, out: str) -> None:
    planets = json.loads(Path(src).read_text(encoding="utf-8"))["planets"]
    out_dir = Path(out)
    tex_dir = out_dir / "img" / "textures"
    tex_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "data").mkdir(parents=True, exist_ok=True)

    bodies = []
    for order, (planet, (bid, size, color, fact)) in enumerate(zip(planets, BODIES)):
        img = Image.open(io.BytesIO(base64.b64decode(planet["texture"]))).convert("RGB")
        img.thumbnail((512, 512))
        rel = f"img/textures/{bid}.jpg"
        img.save(out_dir / rel, "JPEG", quality=80)
        bodies.append({
            "id": bid,
            "name": planet["name"],
            "order": order,
            "color": color,
            "size": size,
            "texture": rel,
            "fact": fact,
            "questions": [
                {"question": q["question"], "answers": q["answers"], "rightAnswer": q["rightAnswer"]}
                for q in planet["questions"]
            ],
        })

    (out_dir / "data" / "planets.json").write_text(
        json.dumps({"bodies": bodies}, ensure_ascii=False, indent=2), encoding="utf-8"
    )


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
