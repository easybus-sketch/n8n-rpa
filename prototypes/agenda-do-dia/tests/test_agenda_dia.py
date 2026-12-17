"""Testes automatizados do protótipo isolado 'Agenda do dia' (Opção 1 — Linha do Tempo Limpa).

Valida fidelidade à referência Opção 1 (paleta #F8F9FB, sidebar branca 248-256px, primário #004152,
sem barra superior escura nem fundo bege), 6 menus clicáveis com estado ativo e teclado, acessibilidade,
preservação de foco e resize no WebKit real, base de skills espelhada (.agents e .claude), isolamento
dos dados fictícios, métricas reais de layout no qa-report.json e execução da suíte JavaScript.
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

    def test_html_follows_opcao1_structure_and_six_clickable_menus(self):
        html = (PROTOTYPE_DIR / "index.html").read_text(encoding="utf-8")
        parser = StructureParser()
        parser.feed(html)

        self.assertIn("Agenda do dia", parser.headings)
        self.assertIn("./styles.css", parser.stylesheets)
        self.assertIn("./data/mock-departures.js", parser.scripts)
        self.assertIn("./app.js", parser.scripts)

        # Sem barra superior escura de protótipo
        self.assertNotIn("env-strip", html, "Barra superior escura de protótipo deve ser removida")
        self.assertNotIn("<table", html, "A tela não deve usar tabela genérica")

        # 6 menus clicáveis obrigatórios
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

        # Elementos essenciais da Opção 1 + tela de login de demonstração
        required_ids = {
            "login-view",
            "login-title",
            "login-form",
            "login-email",
            "login-password",
            "login-error",
            "login-submit-btn",
            "app-shell",
            "agenda-date-label",
            "pier-clock-label",
            "search-input",
            "summary-departures",
            "summary-fleet-total",
            "summary-fleet",
            "summary-occupancy-pct",
            "summary-occupancy",
            "summary-pending",
            "quick-pending-filter-btn",
            "select-recurso",
            "select-status",
            "timeline-container",
            "detail-panel",
            "inspector-body",
            "empty-state",
        }
        self.assertTrue(required_ids.issubset(parser.ids), f"IDs ausentes: {required_ids - parser.ids}")

        # Turnos Manhã, Tarde e Noite
        self.assertIn('data-shift-filter="manha"', html)
        self.assertIn('data-shift-filter="tarde"', html)
        self.assertIn('data-shift-filter="noite"', html)

        # Ícones da sidebar aumentados (21-22px)
        self.assertIn('width="22" height="22"', html, "Ícones da sidebar devem medir 22x22")

        # Único formulário permitido é o login de demonstração local (sem backend/action e fora de escrita operacional)
        form_tags = [(t, attrs) for t, attrs in parser.tags if t == "form"]
        self.assertEqual(len(form_tags), 1, "Apenas o formulário de login de demonstração deve existir")
        self.assertEqual(form_tags[0][1].get("id"), "login-form", "Formulário único deve ser #login-form")
        self.assertNotIn("action", form_tags[0][1], "Login de demonstração não pode enviar para backend")
        self.assertNotIn("method", form_tags[0][1], "Login de demonstração não pode usar envio HTTP")

        # Campos de login sem atributo name para evitar vazamento via GET se JS não carregar
        login_inputs = {
            attrs.get("id"): attrs
            for t, attrs in parser.tags
            if t == "input" and attrs.get("id") in {"login-email", "login-password"}
        }
        self.assertEqual(set(login_inputs.keys()), {"login-email", "login-password"})
        for field_id, attrs in login_inputs.items():
            self.assertNotIn("name", attrs, f"Campo {field_id} não deve ter atributo name")

        # Sem funcionalidades fora de escopo (cadastro, recuperação de senha)
        html_lower = html.lower()
        for forbidden in ("criar conta", "cadastr", "esqueci minha senha", "recuperar senha"):
            self.assertNotIn(forbidden, html_lower, f"Item fora de escopo encontrado no HTML: {forbidden}")

        self.assertNotIn("http://", html)
        self.assertNotIn("https://", html)

    def test_opcao1_palette_accessibility_and_reduced_motion(self):
        html = (PROTOTYPE_DIR / "index.html").read_text(encoding="utf-8")
        css = (PROTOTYPE_DIR / "styles.css").read_text(encoding="utf-8")

        self.assertIn('class="skip-link"', html)
        self.assertIn('href="#main-content"', html)
        self.assertIn('<main id="main-content"', html)
        self.assertIn('<aside class="app-sidebar"', html)
        self.assertIn('<aside class="detail-panel"', html)
        self.assertIn('aria-live="polite"', html)
        self.assertIn('aria-current="page"', html)
        self.assertIn('id="page-title" tabindex="-1"', html)

        # Paleta literal Opção 1 (sem bege/areia anterior)
        self.assertIn("#F8F9FB", css, "Fundo principal deve usar #F8F9FB da Opção 1")
        self.assertIn("#004152", css, "Primário petróleo #004152 da Opção 1 ausente")
        self.assertIn("#CEE6F1", css, "Container secundário #CEE6F1 do menu ativo ausente")
        self.assertNotIn("#F5F3EE", css, "Fundo bege antigo (#F5F3EE) deve ser removido")
        self.assertNotIn("#EDE8DC", css, "Sidebar/superfície bege antiga (#EDE8DC) deve ser removida")

        # Acessibilidade e higiene visual
        self.assertIn(":focus-visible", css)
        self.assertIn(".login-input:focus-visible", css)
        self.assertIn("outline: 2px solid var(--primary);", css)
        self.assertNotRegex(css, r"\.login-input:focus\s*\{[^}]*outline:\s*none", "Foco do campo de login não pode remover outline")
        self.assertIn("prefers-reduced-motion: reduce", css)
        self.assertNotIn("linear-gradient", css, "Evitar gradientes chamativos na operação")
        self.assertNotIn("cell-mobile-label", css, "Mobile não deve repetir rótulos de tabela")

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

        self.assertNotIn("(Fictício)", mock_src)
        self.assertNotIn("(Fictícia)", mock_src)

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

    def test_verifiable_visual_qa_evidence_and_real_webkit_layout_metrics(self):
        expected_cases = [
            ("desktop-login", "desktop-login-1440.png", "login", False, 1440),
            ("mobile-login", "mobile-login-390.png", "login", False, 390),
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
            self.assertFalse(vp.get("sessionHasPassword"), f"Sessão local não pode guardar senha em {label}")
            if expected_module != "login":
                self.assertGreaterEqual(vp["departuresCount"], 9, f"Saídas não renderizadas em {label}")

        # Métricas reais de login e botão Sair em Configurações no WebKit
        desk_login = by_label["desktop-login"]
        mob_login = by_label["mobile-login"]
        self.assertEqual(desk_login.get("bodyBg"), "rgb(248, 249, 251)", "Fundo do login desktop deve ser #F8F9FB")
        self.assertEqual(mob_login.get("bodyBg"), "rgb(248, 249, 251)", "Fundo do login mobile deve ser #F8F9FB")

        desk_cfg = by_label["desktop-configuracoes"]
        mob_cfg = by_label["mobile-configuracoes"]
        self.assertTrue(desk_cfg.get("logoutBtnVisible"), "Botão Sair deve estar visível em Configurações (desktop)")
        self.assertTrue(desk_cfg.get("logoutFlowVerified"), "Fluxo Sair -> Login falhou no WebKit (desktop)")
        self.assertTrue(mob_cfg.get("logoutBtnVisible"), "Botão Sair deve estar visível em Configurações (mobile)")
        self.assertTrue(mob_cfg.get("logoutFlowVerified"), "Fluxo Sair -> Login falhou no WebKit (mobile)")

        # Métricas reais de layout e paleta Opção 1 medidas no WebKit
        desk = by_label["desktop"]
        desk_1024 = by_label["desktop-1024"]
        self.assertTrue(desk.get("focusPreserved"), "Foco de teclado não foi preservado na validação WebKit desktop")
        self.assertEqual(desk.get("bodyBg"), "rgb(248, 249, 251)", "Fundo real do body deve ser #F8F9FB")
        self.assertEqual(desk.get("sidebarBg"), "rgb(255, 255, 255)", "Fundo real da sidebar deve ser #FFFFFF")
        self.assertTrue(248 <= desk.get("sidebarWidth", 0) <= 256, f"Sidebar em 1440px fora de 248-256px: {desk.get('sidebarWidth')}")
        self.assertTrue(248 <= desk_1024.get("sidebarWidth", 0) <= 256, f"Sidebar em 1024px fora de 248-256px: {desk_1024.get('sidebarWidth')}")
        self.assertTrue(15 <= desk.get("navFontSize", 0) <= 16, f"Fonte dos menus fora de 15-16px: {desk.get('navFontSize')}")
        self.assertTrue(21 <= desk.get("navIconSize", 0) <= 22, f"Ícones dos menus fora de 21-22px: {desk.get('navIconSize')}")
        self.assertFalse(desk.get("navItemsOverflow"), "Itens da sidebar não podem quebrar nem estourar")
        self.assertTrue(
            desk_1024.get("resizeFocusPreserved"),
            "Foco de teclado e fechamento do drawer ao redimensionar entre 1024px e 390px falharam no WebKit real",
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
