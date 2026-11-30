#!/usr/bin/env bash
# Executa os cenários críticos contra uma API em execução.
# Uso: ./scripts/cenarios.sh [http://127.0.0.1:3000]
set -euo pipefail

HOST="${1:-http://127.0.0.1:3000}"
SUF="$(date +%s)"
CODIGO="$(printf '%03d' $((SUF % 1000)))"
TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT
PASS=0
FALHAS=0

# req MÉTODO CAMINHO ESPERADO [JSON] — imprime a linha e guarda o corpo em $TMP
req() {
  local metodo="$1" caminho="$2" esperado="$3" corpo="${4:-}" codigo
  if [[ -n "$corpo" ]]; then
    codigo=$(curl -sS -o "$TMP" -w '%{http_code}' -X "$metodo" \
      -H 'content-type: application/json' -d "$corpo" "$HOST$caminho")
  else
    codigo=$(curl -sS -o "$TMP" -w '%{http_code}' -X "$metodo" "$HOST$caminho")
  fi
  printf '%-6s %-46s %s\n' "$metodo" "$caminho" "$codigo"
  if [[ "$codigo" != "$esperado" ]]; then
    FALHAS=$((FALHAS + 1))
    printf '       esperado %s, obtido %s: %s\n' "$esperado" "$codigo" "$(cat "$TMP")"
  else
    PASS=$((PASS + 1))
  fi
}

valor() { jq -r "$1" "$TMP"; }

echo "Cenários de integridade — $HOST"
echo

req POST /api/tutores 201 "{\"nome\":\"Tutor Cenário\",\"cpf\":\"900000000-$CODIGO\"}"
TUTOR=$(valor .id)
req POST /api/animais 201 "{\"nome\":\"Paciente Cenário\",\"especie\":\"Cão\",\"tutorId\":$TUTOR}"
ANIMAL=$(valor .id)
req POST /api/veterinarios 201 "{\"nome\":\"Dra. Cenário\",\"crmv\":\"CRMV-CEN-$SUF\"}"
VET=$(valor .id)

req POST /api/agendamentos 201 "{\"inicio\":\"2026-12-15T09:00:00.000Z\",\"fim\":\"2026-12-15T09:30:00.000Z\",\"animalId\":$ANIMAL,\"veterinarioId\":$VET}"
AGENDA=$(valor .id)
req POST /api/agendamentos 409 "{\"inicio\":\"2026-12-15T09:15:00.000Z\",\"fim\":\"2026-12-15T09:45:00.000Z\",\"animalId\":$ANIMAL,\"veterinarioId\":$VET}"
req PUT "/api/agendamentos/$AGENDA" 204 "{\"status\":\"Confirmado\"}"

req POST /api/fornecedores 201 "{\"razaoSocial\":\"Fornecedor Cenário $SUF\"}"
FORNECEDOR=$(valor .id)
req POST /api/produtos 201 "{\"nome\":\"Insumo Cenário $SUF\",\"preco\":10,\"quantidadeEstoque\":10,\"fornecedorId\":$FORNECEDOR}"
PRODUTO=$(valor .id)
req POST "/api/produtos/$PRODUTO/saida" 201 '{"quantidade":2}'
req POST "/api/produtos/$PRODUTO/saida" 409 '{"quantidade":9999}'
req GET "/api/produtos/$PRODUTO" 200
echo "       saldo após as tentativas: $(valor .quantidadeEstoque) un"
req POST /api/consultas/atendimento 409 "{\"animalId\":$ANIMAL,\"veterinarioId\":$VET,\"observacoesProntuario\":\"Teste de rollback\",\"valorCobrado\":50,\"formaPagamento\":\"Dinheiro\",\"insumos\":[{\"produtoId\":$PRODUTO,\"quantidade\":9999}]}"
req GET /api/consultas 200
echo "       consultas do animal: $(jq --argjson a "$ANIMAL" '[.[] | select(.animalId == $a)] | length' "$TMP")"

req POST /api/consultas 201 "{\"animalId\":$ANIMAL,\"veterinarioId\":$VET}"
CONSULTA=$(valor .id)
PAGAMENTO="{\"valor\":80,\"formaPagamento\":\"Pix\",\"consultaId\":$CONSULTA}"
req POST /api/pagamentos 201 "$PAGAMENTO"
PAG_ID=$(valor .id)
req PUT "/api/pagamentos/$PAG_ID/pagar" 204
req PUT "/api/pagamentos/$PAG_ID/pagar" 409

req POST /api/tutores 409 "{\"nome\":\"Tutor Duplicado\",\"cpf\":\"900000000-$CODIGO\"}"
req DELETE "/api/tutores/$TUTOR" 409

echo
echo "$PASS verificações ok, $FALHAS falha(s)."
[[ "$FALHAS" -eq 0 ]]
