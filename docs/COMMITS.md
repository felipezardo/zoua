# Mensagens de commit

Padrão **Conventional Commits** em português: `tipo(escopo): resumo no imperativo, sem ponto final`.

| Tipo | Quando |
|---|---|
| `feat` | funcionalidade nova |
| `fix` | correção de erro |
| `refactor` | reorganização sem mudar o comportamento |
| `style` | só visual (CSS, formatação) |
| `docs` | documentação |
| `test` | testes |
| `chore` | ferramentas, configuração, dependências |
| `perf` | desempenho |

Escopos usados: `ficha`, `jornada`, `cena`, `combate`, `rede`, `firebase`, `musica`, `tabelas`, `arte`, `mapa`, `ui`.

Exemplos: `feat(cena): salvar e abrir cenas prontas`, `fix(rede): limpar a sala vazia ao conectar`, `refactor: organizar scripts e estilos em pastas`.

Dicas: um commit por assunto; corpo do commit (linha em branco e texto) explica o porquê quando não é óbvio; rode `python3 tests/rodar.py` antes de enviar.
