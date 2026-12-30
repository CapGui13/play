/*
 * PLAY extension to the pinned upstream DDS Web browser wrapper.
 * DDS upstream (Apache-2.0) is compiled unchanged; this additional
 * entry point requests only an optimum lead, not every possible lead.
 */
#include "web/dds_web_wasm.cpp"

extern "C" EMSCRIPTEN_KEEPALIVE
auto dds_web_solve_contract(const char* pbn, int trump, int first,
                            int* out_defender_tricks) -> int
{
  if (pbn == nullptr || out_defender_tricks == nullptr ||
      trump < 0 || trump > 4 || first < 0 || first > 3) {
    return RETURN_UNKNOWN_FAULT;
  }

  Deal dl{};
  dl.trump = trump;
  dl.first = first;
  if (convert_from_pbn(pbn, dl.remainCards) != RETURN_NO_FAULT) {
    return RETURN_PBN_FAULT;
  }

  // A full-deal contract needs only the MAXIMUM score of the side to
  // lead (the defenders); the old worker computed that same maximum by
  // enumerating every lead. Force an exact score, even for one group.
  SolverContext& ctx = web_leads_context();
  ctx.reset_for_solve();
  FutureTricks fut{};
  const int res = solve_board(ctx, dl, /*target=*/-1, /*solutions=*/1,
                              /*mode=*/1, &fut);
  if (res != RETURN_NO_FAULT) {
    return res;
  }
  if (fut.cards < 1 || fut.score[0] < 0 || fut.score[0] > 13) {
    return RETURN_UNKNOWN_FAULT;
  }
  *out_defender_tricks = fut.score[0];
  return RETURN_NO_FAULT;
}
