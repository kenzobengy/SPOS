/* OpenLab (SPOS): stato della partita per il registro e le note del collaudo, letto dalla pagina web.
 * Solo nella build per il browser; non cambia nulla del gioco. */
#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#include <stdio.h>
#include <stdint.h>
#include "ball_physics.h"

extern Sprite _ballSprite;
extern TeamGeneralInfo _topTeamData, _bottomTeamData;
extern uint16_t _gameState, _gameStatePl;
extern uint8_t _gameTime[4];
extern uint16_t _statsTeam1Goals, _statsTeam2Goals;
extern volatile uint16_t _paused;
extern int16_t _team1NumAllowedInjuries, _team2NumAllowedInjuries;

/* OpenLab v1.3: niente infortuni nel collaudo (0 infortuni concessi a squadra) */
EMSCRIPTEN_KEEPALIVE void spos_noinj(void) { _team1NumAllowedInjuries = 0; _team2NumAllowedInjuries = 0; }
EMSCRIPTEN_KEEPALIVE int spos_paused(void) { return _paused ? 1 : 0; }

static char s_buf[4096];

static int put_team(char *p, int n, TeamGeneralInfo *t)
{
    int k = snprintf(p, n, "{\"has\":%d,\"ctl\":%d,\"pl\":[", (int)t->playerHasBall,
                     (t->controlledPlayer && t->spritesTable) ? (int)t->controlledPlayer->playerOrdinal : -1);
    for (int i = 0; i < 11 && t->spritesTable && k < n - 64; i++) {
        Sprite *s = t->spritesTable[i];
        if (!s) { k += snprintf(p + k, n - k, "%snull", i ? "," : ""); continue; }
        k += snprintf(p + k, n - k, "%s[%d,%d,%d,%d]", i ? "," : "", (int)s->x.s.i, (int)s->y.s.i, (int)s->playerState, (int)s->speed);
    }
    k += snprintf(p + k, n - k, "]}");
    return k;
}

EMSCRIPTEN_KEEPALIVE const char *spos_state(void)
{
    Sprite *b = &_ballSprite;
    int minute = _gameTime[1] * 100 + _gameTime[2] * 10 + _gameTime[3];
    int k = snprintf(s_buf, sizeof s_buf,
        "{\"pz\":%d,\"st\":%d,\"pl\":%d,\"min\":%d,\"score\":[%d,%d],\"ball\":[%d,%d,%d,%d,%d,%d],\"top\":",
        (int)(_paused ? 1 : 0), (int)_gameState, (int)_gameStatePl, minute, (int)_statsTeam1Goals, (int)_statsTeam2Goals,
        (int)b->x.s.i, (int)b->y.s.i, (int)b->z.s.i, (int)b->speed, (int)b->destX, (int)b->destY);
    k += put_team(s_buf + k, (int)sizeof s_buf - k, &_topTeamData);
    k += snprintf(s_buf + k, sizeof s_buf - k, ",\"bot\":");
    k += put_team(s_buf + k, (int)sizeof s_buf - k, &_bottomTeamData);
    snprintf(s_buf + k, sizeof s_buf - k, "}");
    return s_buf;
}
#endif
