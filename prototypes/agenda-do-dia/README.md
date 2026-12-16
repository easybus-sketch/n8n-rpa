# Protótipo isolado — Agenda do dia (`turismo-agenda-dia-001`)

Protótipo visual e funcional **100% isolado** da tela **Agenda do dia**, listando saídas fictícias de operação turística com **horário**, **cliente fictício** e **embarcação/veículo fictício**.

## Escopo atendido
- Listagem cronológica das saídas do dia com:
  - Horário de saída e identificador fictício
  - Cliente fictício e quantidade prevista de passageiros
  - Embarcação ou veículo fictício (com categoria e código)
  - Passeio, ponto de encontro, observação operacional e status
- Resumo operacional (contadores de saídas, embarcações, veículos e passageiros fictícios)
- Filtros locais por busca textual, tipo de recurso (`Todos`, `Embarcações`, `Veículos`) e status
- Dados estritamente fictícios em `data/mock-departures.js`, sem integração externa

## Fora de escopo
- Banco de dados real, APIs ou alteração de produção
- Dados reais de clientes
- Publicação, aplicativo do cliente ou pagamentos

## Como abrir no navegador
Abra diretamente o arquivo `prototypes/agenda-do-dia/index.html` no navegador ou sirva localmente com Python:

```bash
python3 -m http.server 8080 --directory prototypes/agenda-do-dia
```

Depois acesse `http://127.0.0.1:8080`.

## Como rodar os testes
A partir da raiz do repositório:

```bash
python3 -m unittest discover -s prototypes/agenda-do-dia/tests -v
```

Também é possível executar diretamente a suíte JavaScript (com `node` ou macOS `jsc`):

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc prototypes/agenda-do-dia/tests/agenda-dia.test.js
```
