"""Testes automatizados do protótipo isolado 'Agenda do dia'.

Valida estrutura HTML/CSS, resolução local dos assets, isolamento dos dados fictícios
e execução dos testes JS (sem dependências externas).
"""

import re
import shutil
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path


PROTOTYPE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = PROTOTYPE_DIR.parent.parent
JSC_PATH = Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc")


class StructureParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.scripts = []
        self.stylesheets = []
        self.headings = []
        self._capture_heading = False

    def handle_starttag(self, tag, attrs):
        attr_map = dict(attrs)
        if "id" in attr_map:
            self.ids.add(attr_map["id"])
        if tag == "script" and "src" in attr_map:
            self.scripts.append(attr_map["src"])
        if tag == "link" and attr_map.get("rel") == "stylesheet" and "href" in attr_map:
            self.stylesheets.append(attr_map["href"])
        if tag in ("h1", "h2"):
            self._capture_heading = True

    def handle_endtag(self, tag):
        if tag in ("h1", "h2"):
            self._capture_heading = False

    def handle_data(self, data):
        if self._capture_heading and data.strip():
            self.headings.append(data.strip())


class AgendaDiaPrototypeTests(unittest.TestCase):
    def test_required_files_exist(self):
        expected = [
            PROTOTYPE_DIR / "index.html",
            PROTOTYPE_DIR / "styles.css",
            PROTOTYPE_DIR / "app.js",
            PROTOTYPE_DIR / "data" / "mock-departures.js",
            PROTOTYPE_DIR / "tests" / "agenda-dia.test.js",
            PROTOTYPE_DIR / "README.md",
        ]
        for file_path in expected:
            self.assertTrue(file_path.is_file(), f"Arquivo esperado não encontrado: {file_path}")

    def test_html_structure_and_required_elements(self):
        html = (PROTOTYPE_DIR / "index.html").read_text(encoding="utf-8")
        parser = StructureParser()
        parser.feed(html)

        self.assertIn("Agenda do dia", parser.headings)
        self.assertIn("./styles.css", parser.stylesheets)
        self.assertIn("./data/mock-departures.js", parser.scripts)
        self.assertIn("./app.js", parser.scripts)

        required_ids = {
            "environment-badge",
            "agenda-date-label",
            "departures-tbody",
            "search-input",
            "status-filter",
            "empty-state",
            "kpi-total",
            "kpi-embarcacoes",
            "kpi-veiculos",
            "kpi-passageiros",
            "kpi-passageiros-hint",
        }
        self.assertTrue(required_ids.issubset(parser.ids), f"IDs ausentes: {required_ids - parser.ids}")
        self.assertIn("Passageiros no filtro", html)
        self.assertNotIn("contagem fictícia do dia", html)

        # Garante que não há chamadas externas (CDN, fontes externas, APIs)
        self.assertNotIn("http://", html)
        self.assertNotIn("https://", html)

    def test_mobile_table_semantics_preserved(self):
        html = (PROTOTYPE_DIR / "index.html").read_text(encoding="utf-8")
        css = (PROTOTYPE_DIR / "styles.css").read_text(encoding="utf-8")

        self.assertIn('role="table"', html)
        self.assertIn('aria-labelledby="schedule-heading"', html)
        self.assertIn('<thead role="rowgroup">', html)
        self.assertIn('<tbody id="departures-tbody" role="rowgroup">', html)
        self.assertEqual(html.count('role="columnheader"'), 5)

        # No mobile, o cabeçalho permanece acessível (visually hidden) em vez de display: none
        self.assertIsNone(
            re.search(r"\.schedule-table\s+thead\s*\{[^}]*display\s*:\s*none", css, re.DOTALL),
            "thead não deve usar display: none no mobile",
        )
        self.assertIn("clip-path: inset(50%)", css)
        self.assertIn(".cell-mobile-label", css)
        self.assertNotIn("attr(data-label)", css)

    def test_mock_data_is_isolated_and_fictitious(self):
        mock_src = (PROTOTYPE_DIR / "data" / "mock-departures.js").read_text(encoding="utf-8")
        self.assertIn("isMockData: true", mock_src)
        self.assertIn("recursoTipo: 'embarcacao'", mock_src)
        self.assertIn("recursoTipo: 'veiculo'", mock_src)

        # Garante ausência de padrões sensíveis (CPF, emails reais, tokens, chaves)
        self.assertIsNone(re.search(r"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b", mock_src))
        self.assertIsNone(re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", mock_src))
        self.assertIsNone(re.search(r"(sk_|ghp_|AKIA|Bearer\s+[A-Za-z0-9])", mock_src))

        # Nenhum arquivo .env no protótipo
        env_files = list(PROTOTYPE_DIR.rglob(".env*"))
        self.assertEqual(env_files, [], f"Arquivos .env não permitidos: {env_files}")

    def test_javascript_unit_and_dom_suite(self):
        js_test_file = PROTOTYPE_DIR / "tests" / "agenda-dia.test.js"
        node_bin = shutil.which("node")

        if node_bin:
            cmd = [node_bin, str(js_test_file)]
        elif JSC_PATH.is_file():
            cmd = [str(JSC_PATH), str(js_test_file)]
        else:
            self.skipTest("Nenhum runtime JS (node ou jsc) disponível neste ambiente.")

        result = subprocess.run(
            cmd,
            cwd=str(REPO_ROOT),
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(
            result.returncode,
            0,
            f"Testes JS falharam:\nSTDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}",
        )
        self.assertIn("Resumo JS:", result.stdout)

    def test_relative_assets_resolve_and_are_non_empty(self):
        html = (PROTOTYPE_DIR / "index.html").read_text(encoding="utf-8")
        parser = StructureParser()
        parser.feed(html)

        referenced_assets = parser.stylesheets + parser.scripts
        self.assertGreaterEqual(len(referenced_assets), 3)

        for rel_path in referenced_assets:
            self.assertFalse(rel_path.startswith("http"), f"Referência externa não permitida: {rel_path}")
            resolved = (PROTOTYPE_DIR / rel_path).resolve()
            self.assertTrue(
                str(resolved).startswith(str(PROTOTYPE_DIR.resolve())),
                f"Asset fora do diretório isolado: {rel_path}",
            )
            self.assertTrue(resolved.is_file(), f"Asset referenciado não existe: {rel_path}")
            content = resolved.read_text(encoding="utf-8")
            self.assertGreater(len(content.strip()), 0, f"Asset vazio: {rel_path}")


if __name__ == "__main__":
    unittest.main(verbosity=2)
