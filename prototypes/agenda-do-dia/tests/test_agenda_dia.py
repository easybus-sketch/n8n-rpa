"""Testes automatizados do protótipo isolado 'Agenda do dia' (Central de Operação do Píer).

Valida arquitetura de linha do tempo, ausência de 4 KPIs/tabela genérica, acessibilidade,
preservação de foco, base de skills espelhada (.agents e .claude), isolamento dos dados
fictícios, evidências visuais verificáveis e execução da suíte JavaScript.
"""

import json
import re
import shutil
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path


PROTOTYPE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = PROTOTYPE_DIR.parent.parent
AGENTS_SKILLS_DIR = REPO_ROOT / ".agents" / "skills"
CLAUDE_SKILLS_DIR = REPO_ROOT / ".claude" / "skills"
SCREENSHOTS_DIR = PROTOTYPE_DIR / "screenshots"
JSC_PATH = Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc")

REQUIRED_SKILLS = [
    "frontend-product-design",
    "visual-qa-screenshots",
    "accessibility-qa",
    "rpa-orchestration",
]


class StructureParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.scripts = []
        self.stylesheets = []
        self.headings = []
        self.tags = []
        self._capture_heading = False

    def handle_starttag(self, tag, attrs):
        attr_map = dict(attrs)
        self.tags.append((tag, attr_map))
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
    def test_required_files_and_root_governance_exist(self):
        expected = [
            REPO_ROOT / "AGENTS.md",
            REPO_ROOT / "CLAUDE.md",
            REPO_ROOT / "docs" / "design-system-pier.md",
            REPO_ROOT / "docs" / "rpa-workflow-contract.md",
            PROTOTYPE_DIR / "index.html",
            PROTOTYPE_DIR / "styles.css",
            PROTOTYPE_DIR / "app.js",
            PROTOTYPE_DIR / "data" / "mock-departures.js",
            PROTOTYPE_DIR / "tests" / "agenda-dia.test.js",
            PROTOTYPE_DIR / "README.md",
        ]
        for file_path in expected:
            self.assertTrue(file_path.is_file(), f"Arquivo esperado não encontrado: {file_path}")

    def test_html_uses_pier_timeline_and_removes_kpi_table_axis(self):
        html = (PROTOTYPE_DIR / "index.html").read_text(encoding="utf-8")
        parser = StructureParser()
        parser.feed(html)

        self.assertIn("Agenda do dia", parser.headings)
        self.assertIn("./styles.css", parser.stylesheets)
        self.assertIn("./data/mock-departures.js", parser.scripts)
        self.assertIn("./app.js", parser.scripts)

        # Navegação lateral desktop e mobile com os 6 menus clicáveis obrigatórios
        for nav_label in (
            "Agenda",
            "Reservas",
            "Clientes",
            "Embarcações",
            "Financeiro",
            "Configurações",
        ):
            self.assertIn(nav_label, html, f"Item de navegação ausente: {nav_label}")

        nav_buttons = [
            attrs
            for tag, attrs in parser.tags
            if tag == "button" and "data-nav-item" in attrs
        ]
        self.assertEqual(
            len(nav_buttons),
            12,
            "Os 6 menus devem ser botões clicáveis tanto na sidebar desktop quanto no drawer mobile",
        )
        for attrs in nav_buttons:
            self.assertEqual(attrs.get("type"), "button", "Menu deve ser button type=button")
            self.assertNotEqual(
                attrs.get("aria-disabled"),
                "true",
                f"Menu {attrs.get('data-nav-item')} deve ser clicável (sem aria-disabled)",
            )

        module_views = {
            attrs.get("data-module-view")
            for _, attrs in parser.tags
            if "data-module-view" in attrs
        }
        self.assertEqual(
            module_views,
            {"agenda", "reservas", "clientes", "embarcacoes", "financeiro", "configuracoes"},
            "Todas as 6 visões de módulo somente leitura devem existir no HTML",
        )

        # Eixo da interface: resumo compacto + próxima saída/exceções + filtros em chips + linha do tempo + detalhes
        required_ids = {
            "environment-badge",
            "readonly-badge",
            "agenda-date-label",
            "pier-clock-label",
            "search-input",
            "summary-departures",
            "summary-fleet",
            "summary-occupancy",
            "summary-pending",
            "next-departure-card",
            "exceptions-list",
            "timeline-container",
            "detail-panel",
            "inspector-body",
            "empty-state",
        }
        self.assertTrue(required_ids.issubset(parser.ids), f"IDs ausentes: {required_ids - parser.ids}")

        # Confirma remoção da grade de 4 KPIs grandes e da tabela genérica
        self.assertNotIn("<table", html, "A tela não deve usar tabela genérica como eixo da interface")
        self.assertNotIn("kpi-total", html, "Os 4 KPIs grandes devem ser substituídos por resumo compacto")

        # Turnos Manhã, Tarde e Noite nos filtros em chips
        self.assertIn('data-shift-filter="manha"', html)
        self.assertIn('data-shift-filter="tarde"', html)
        self.assertIn('data-shift-filter="noite"', html)

        # Escopo estritamente somente leitura e sem chamadas externas
        form_tags = [t for t, _ in parser.tags if t == "form"]
        self.assertEqual(form_tags, [], "Protótipo somente leitura não deve conter formulários de escrita")
        self.assertNotIn("http://", html)
        self.assertNotIn("https://", html)

    def test_accessibility_landmarks_and_reduced_motion(self):
        html = (PROTOTYPE_DIR / "index.html").read_text(encoding="utf-8")
        css = (PROTOTYPE_DIR / "styles.css").read_text(encoding="utf-8")

        self.assertIn('class="skip-link"', html)
        self.assertIn('href="#main-content"', html)
        self.assertIn('<main id="main-content"', html)
        self.assertIn('<aside class="app-sidebar"', html)
        self.assertIn('<aside class="detail-panel"', html)
        self.assertIn('aria-live="polite"', html)
        self.assertIn('aria-current="page"', html)

        # Paleta própria, sidebar levemente maior, fonte/ícones maiores e acessibilidade visual no CSS
        self.assertIn(":focus-visible", css)
        self.assertIn("prefers-reduced-motion: reduce", css)
        self.assertNotIn("linear-gradient", css, "Evitar gradientes chamativos na operação")
        self.assertNotIn("cell-mobile-label", css, "Mobile não deve repetir rótulos de tabela")
        self.assertIn("grid-template-columns: 248px minmax(0, 1fr);", css, "Sidebar desktop deve estar na faixa 248–256px (248px)")
        narrow_media_idx = css.find("@media (max-width: 1180px)")
        self.assertNotEqual(narrow_media_idx, -1, "Media query tablet/desktop estreito (max-width: 1180px) ausente")
        mobile_break_idx = css.find("@media (max-width: 1023px)", narrow_media_idx)
        narrow_css = css[narrow_media_idx:mobile_break_idx]
        self.assertIn(
            "grid-template-columns: 248px minmax(0, 1fr);",
            narrow_css,
            "Entre 1024px e 1180px a sidebar deve manter largura maior (248px), não reduzir abaixo de 224px",
        )
        self.assertNotIn("212px", narrow_css, "Sidebar entre 1024px e 1180px não deve cair para 212px")
        self.assertIn("font-size: 16px;", css, "Fonte base deve estar levemente aumentada (16px)")
        self.assertIn('width="20" height="20"', html, "Ícones da sidebar devem estar levemente aumentados (20x20)")
        self.assertIn('id="page-title" tabindex="-1"', html, "Título principal deve aceitar foco programático ao voltar para Agenda")
        self.assertIn('placeholder="Buscar passeio, cliente ou recurso..."', html, "Placeholder da busca deve ser conciso sem corte")
        self.assertIsNotNone(
            re.search(r"\.exception-chip__text\s*\{[^}]*white-space:\s*normal", css, re.DOTALL),
            ".exception-chip__text deve permitir quebra de linha sem truncar pendências",
        )

        # Alvo de toque >= 44px no botão principal do estado vazio no mobile
        mobile_media_idx = css.find("@media (max-width: 768px)")
        self.assertNotEqual(mobile_media_idx, -1, "Media query mobile (max-width: 768px) ausente")
        mobile_css = css[mobile_media_idx:]
        self.assertIsNotNone(
            re.search(r"\.primary-btn\s*\{[^}]*min-height:\s*44px", mobile_css, re.DOTALL),
            ".primary-btn deve ter min-height: 44px dentro de @media (max-width: 768px)",
        )

    def test_mock_data_is_isolated_clean_and_fictitious(self):
        mock_src = (PROTOTYPE_DIR / "data" / "mock-departures.js").read_text(encoding="utf-8")
        self.assertIn("isMockData: true", mock_src)
        self.assertIn("isReadOnly: true", mock_src)
        self.assertIn("turno: 'manha'", mock_src)
        self.assertIn("turno: 'tarde'", mock_src)
        self.assertIn("turno: 'noite'", mock_src)
        self.assertIn("recursoTipo: 'embarcacao'", mock_src)
        self.assertIn("recursoTipo: 'veiculo'", mock_src)
        self.assertIn("responsavel:", mock_src)
        self.assertIn("pendencia:", mock_src)
        self.assertIn("proximaAcao:", mock_src)

        # Não repetir "(Fictício)" / "(Fictícia)" em todos os campos
        self.assertNotIn("(Fictício)", mock_src)
        self.assertNotIn("(Fictícia)", mock_src)

        # Garante ausência de padrões sensíveis (CPF, emails, tokens)
        self.assertIsNone(re.search(r"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b", mock_src))
        self.assertIsNone(re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", mock_src))
        self.assertIsNone(re.search(r"(sk_|ghp_|AKIA|Bearer\s+[A-Za-z0-9])", mock_src))

        env_files = list(REPO_ROOT.rglob(".env*"))
        self.assertEqual(env_files, [], f"Arquivos .env não permitidos: {env_files}")

    def test_repository_skills_exist_and_mirror_exactly_between_agents_and_claude(self):
        for skill_name in REQUIRED_SKILLS:
            agent_skill = AGENTS_SKILLS_DIR / skill_name / "SKILL.md"
            claude_skill = CLAUDE_SKILLS_DIR / skill_name / "SKILL.md"

            self.assertTrue(agent_skill.is_file(), f"Skill ausente em .agents: {agent_skill}")
            self.assertTrue(claude_skill.is_file(), f"Espelho ausente em .claude: {claude_skill}")

            agent_text = agent_skill.read_text(encoding="utf-8")
            claude_text = claude_skill.read_text(encoding="utf-8")

            self.assertEqual(agent_text, claude_text, f"Conteúdo divergente entre .agents e .claude em {skill_name}")
            self.assertTrue(agent_text.startswith("---\n"), f"Frontmatter ausente em {agent_skill}")
            self.assertIn(f"name: {skill_name}", agent_text)
            self.assertIn("description:", agent_text)

            # Sem credenciais ou scripts de rede nas skills
            self.assertIsNone(re.search(r"(curl\s+|wget\s+|URLSession|http://|https://)", agent_text))

        agent_script = AGENTS_SKILLS_DIR / "visual-qa-screenshots" / "scripts" / "capture_screenshots.swift"
        claude_script = CLAUDE_SKILLS_DIR / "visual-qa-screenshots" / "scripts" / "capture_screenshots.swift"
        self.assertTrue(agent_script.is_file(), "Script WebKit ausente em .agents")
        self.assertTrue(claude_script.is_file(), "Script WebKit espelho ausente em .claude")
        script_text = agent_script.read_text(encoding="utf-8")
        self.assertEqual(script_text, claude_script.read_text(encoding="utf-8"))
        self.assertNotIn("URLSession", script_text, "Script de QA visual não pode fazer chamadas de rede")
        self.assertNotIn("http://", script_text)
        self.assertNotIn("https://", script_text)

    def test_verifiable_visual_qa_evidence_and_no_overflow(self):
        expected_cases = [
            ("desktop", "desktop-1440.png", "agenda", False, 1440),
            ("desktop-1024", "desktop-1024.png", "agenda", False, 1024),
            ("desktop-reservas", "desktop-reservas-1440.png", "reservas", False, 1440),
            ("desktop-clientes", "desktop-clientes-1440.png", "clientes", False, 1440),
            ("desktop-embarcacoes", "desktop-embarcacoes-1440.png", "embarcacoes", False, 1440),
            ("desktop-financeiro", "desktop-financeiro-1440.png", "financeiro", False, 1440),
            ("desktop-configuracoes", "desktop-configuracoes-1440.png", "configuracoes", False, 1440),
            ("mobile", "mobile-390.png", "agenda", False, 390),
            ("mobile-menu-open", "mobile-menu-open-390.png", "agenda", True, 390),
            ("mobile-reservas", "mobile-reservas-390.png", "reservas", False, 390),
            ("mobile-clientes", "mobile-clientes-390.png", "clientes", False, 390),
            ("mobile-embarcacoes", "mobile-embarcacoes-390.png", "embarcacoes", False, 390),
            ("mobile-financeiro", "mobile-financeiro-390.png", "financeiro", False, 390),
            ("mobile-configuracoes", "mobile-configuracoes-390.png", "configuracoes", False, 390),
        ]
        png_signature = b"\x89PNG\r\n\x1a\n"
        for _, filename, _, _, _ in expected_cases:
            png_path = SCREENSHOTS_DIR / filename
            self.assertTrue(png_path.is_file(), f"Evidência PNG não encontrada: {png_path}")
            data = png_path.read_bytes()
            self.assertTrue(data.startswith(png_signature), f"Arquivo não é PNG válido: {png_path}")
            self.assertGreater(len(data), 10_000, f"PNG suspeitosamente pequeno: {png_path}")

        report_path = SCREENSHOTS_DIR / "qa-report.json"
        self.assertTrue(report_path.is_file(), f"Relatório verificável ausente: {report_path}")
        report = json.loads(report_path.read_text(encoding="utf-8"))
        self.assertTrue(report.get("allPassed"), f"Relatório de QA visual falhou: {report}")

        by_label = {vp["label"]: vp for vp in report.get("viewports", [])}
        for label, filename, expected_module, expected_mobile_nav, expected_width in expected_cases:
            self.assertIn(label, by_label, f"Estado visual ausente no qa-report.json: {label}")
            vp = by_label[label]
            self.assertEqual(vp["file"], filename, f"Arquivo inesperado para {label}")
            self.assertEqual(vp["viewportWidth"], expected_width, f"Viewport inesperado para {label}")
            self.assertEqual(vp.get("activeModule"), expected_module, f"Módulo ativo inesperado em {label}")
            self.assertEqual(vp.get("mobileNavOpen"), expected_mobile_nav, f"Estado mobileNavOpen inesperado em {label}")
            self.assertFalse(vp["overflowX"], f"Overflow horizontal detectado em {label}: {vp}")
            self.assertLessEqual(vp["scrollWidth"], vp["clientWidth"], f"scrollWidth > clientWidth em {label}")
            self.assertEqual(vp["offendingElements"], [], f"Elementos extrapolando viewport em {label}: {vp}")
            self.assertGreaterEqual(vp["departuresCount"], 9, f"Saídas não renderizadas em {label}")

        self.assertTrue(
            by_label["desktop"].get("focusPreserved"),
            "Foco de teclado não foi preservado na validação WebKit desktop",
        )
        self.assertEqual(
            by_label["desktop"].get("sidebarWidth"),
            248,
            "Sidebar em 1440px deve medir 248px no WebKit real",
        )
        self.assertEqual(
            by_label["desktop-1024"].get("sidebarWidth"),
            248,
            "Sidebar em 1024px deve manter 248px no WebKit real",
        )
        self.assertTrue(
            by_label["desktop-1024"].get("resizeFocusPreserved"),
            "Foco de teclado ao redimensionar entre 1024px e 390px não foi preservado no WebKit real",
        )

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
