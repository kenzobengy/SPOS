// Super Peppe per Wii: avvio, comandi, audio, scheda SD
#include <gccore.h>
#include <wiiuse/wpad.h>
#include <ogc/lwp.h>
#include <ogc/lwp_watchdog.h>
#include <asndlib.h>
#include <mp3player.h>
#include <fat.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <malloc.h>
#include <math.h>
#include <unistd.h>
#include "gfx.h"
#include "plat.h"
extern void gfx_video(void); extern void *gfx_xfb(void); extern GXRModeObj *gfx_mode(void); extern int gfx_hz, gfx_modo; extern void gfx_usemode(int), gfx_info(char *, int); extern const char *gfx_modename(void); extern int gfx_vivo(void), gfx_tent; extern void gfx_black(void); static void *conb; // le scritte da terminale (nostre e delle librerie) finiscono qui, fuori dallo schermo
int plat_shot; static char dir[256] = "sd:/apps/SuperPeppe/"; static volatile int quit; static uint8_t *big; static size_t bo; 
#define BIG (18 << 20)
#ifndef LET
#define LET C
#endif
#define ST2(x) #x
#define ST(x) ST2(x)
#define LOGN "spos_log_" ST(LET) ".txt"
static FILE *op(const char *n, const char *m) { char b[320]; snprintf(b, 320, "%s%s", dir, n); return fopen(b, m); }
FILE *plat_pak(void) { static const char *D[] = { "", "sd:/apps/SuperPeppe/", "sd:/apps/superpeppe/", "usb:/apps/SuperPeppe/", "sd:/", NULL }; for (int i = 0; D[i]; i++) { if (*D[i]) strcpy(dir, D[i]); FILE *f = op("spos.pak", "rb"); if (f) { static char vb[65536] __attribute__((aligned(32))); setvbuf(f, vb, _IOFBF, sizeof vb); return f; } } return NULL; }
void *plat_big(size_t n) { void *p = big + bo; bo += (n + 31) & ~31; if (bo > BIG) { plat_log("ambiente troppo grande"); bo = 0; return big; } return p; } void plat_bigreset(void) { GX_DrawDone(); bo = 0; }
int plat_zitto; void plat_log(const char *s) { if (!plat_zitto) printf("%s\n", s); static int n; if (n++ > 120) return; FILE *f = op(LOGN, n == 1 ? "w" : "a"); if (f) { fprintf(f, "%s\n", s); fclose(f); } }
char *plat_load(void) { FILE *f = op("spos_opzioni.txt", "rb"); if (!f) return NULL; char *b = calloc(1, 4096); if (!fread(b, 1, 4095, f)) b[0] = 0; fclose(f); return b; }
void plat_save(const char *s) { static char last[4096]; if (!strncmp(last, s, 4095)) return; strncpy(last, s, 4095); FILE *f = op("spos_opzioni.txt", "wb"); if (f) { fputs(s, f); fclose(f); } }
void plat_note(const char *s) { static int n; FILE *f = op("spos_palla.txt", n++ ? "a" : "w"); if (f) { fputs(s, f); fclose(f); } }
void plat_quit(void) { quit = 1; }
// ---------- audio ----------
static int vol(float v) { int x = v * 255; return x < 0 ? 0 : x > 255 ? 255 : x; }
void snd_play(int ch, const int16_t *b, uint32_t n, int hz, float v, int loop) { n &= ~31; if (loop) ASND_SetInfiniteVoice(ch + 1, VOICE_MONO_16BIT, hz, 0, (void *)b, n, vol(v), vol(v)); else ASND_SetVoice(ch + 1, VOICE_MONO_16BIT, hz, 0, (void *)b, n, vol(v), vol(v), NULL); }
void snd_vol(int ch, float v) { static int last = -1; int x = vol(v); if (x != last) { last = x; ASND_ChangeVolumeVoice(ch + 1, x, x); } }
static const uint8_t *mp; static uint32_t mpn; static int mon; void snd_music(const uint8_t *p, uint32_t n, int on) { if (on && mp != p && MP3Player_IsPlaying()) MP3Player_Stop(); mp = p; mpn = n; mon = on; if (on) { if (!MP3Player_IsPlaying()) { MP3Player_Volume(150); MP3Player_PlayBuffer(p, n, NULL); } } else MP3Player_Stop(); }
// ---------- comandi ----------
static int rum; void plat_rumble(int ms) { rum = ms; for (int i = 0; i < 4; i++) { WPAD_Rumble(i, 1); PAD_ControlMotor(i, PAD_MOTOR_RUMBLE); } } static void rumtick(int ms) { if (rum > 0) { rum -= ms; if (rum <= 0) for (int i = 0; i < 4; i++) { WPAD_Rumble(i, 0); PAD_ControlMotor(i, PAD_MOTOR_STOP); } } }
static u64 gapt; static int gapm, gcpad, wseen; int plat_gap(void) { int g = gapm; gapm = 0; return g; }
int plat_batt(void) { int m = -1, on = 0; for (int i = 0; i < 4; i++) { WPADData *d = WPAD_Data(i); if (d && d->err == WPAD_ERR_NONE) { on = 1; int l = WPAD_BatteryLevel(i) / 2; if (l > 100) l = 100; if (l > 0 && (m < 0 || l < m)) m = l; } } if (on) wseen = 1; else if (wseen && !gcpad) return -2; return m; }
static int vcomb; static void readpads(float *ox, float *oy, int *ob) { float x = 0, y = 0; int b = 0; { int c = WPAD_ScanPads(); u64 t = gettime(); if (c > 0 || !gapt) gapt = t; else { int g = ticks_to_millisecs(t - gapt); if (g > gapm) gapm = g; } gcpad = PAD_ScanPads(); } vcomb = 0;
  for (int i = 0; i < 4; i++) { u32 h = WPAD_ButtonsHeld(i); WPADData *d = WPAD_Data(i); if (d && d->err == WPAD_ERR_NONE) { if ((h & WPAD_BUTTON_1) && (h & WPAD_BUTTON_2)) vcomb = 1; if (h & WPAD_BUTTON_HOME) b |= 16; if (h & WPAD_BUTTON_PLUS) b |= 4; int e = d->exp.type;
      if (e == WPAD_EXP_NUNCHUK) { float m = d->exp.nunchuk.js.mag, a = d->exp.nunchuk.js.ang * (float)M_PI / 180; if (m > 0.35f) { x += sinf(a) * fminf(m, 1); y -= cosf(a) * fminf(m, 1); } if (h & WPAD_BUTTON_LEFT) x -= 1; if (h & WPAD_BUTTON_RIGHT) x += 1; if (h & WPAD_BUTTON_UP) y -= 1; if (h & WPAD_BUTTON_DOWN) y += 1; if (h & (WPAD_BUTTON_A | WPAD_BUTTON_B | WPAD_NUNCHUK_BUTTON_Z)) b |= 1; if (h & (WPAD_BUTTON_1 | WPAD_NUNCHUK_BUTTON_C)) b |= 2; if (h & WPAD_BUTTON_MINUS) b |= 8; }
      else if (e == WPAD_EXP_CLASSIC) { float m = d->exp.classic.ljs.mag, a = d->exp.classic.ljs.ang * (float)M_PI / 180; if (m > 0.35f) { x += sinf(a) * fminf(m, 1); y -= cosf(a) * fminf(m, 1); } if (h & WPAD_CLASSIC_BUTTON_LEFT) x -= 1; if (h & WPAD_CLASSIC_BUTTON_RIGHT) x += 1; if (h & WPAD_CLASSIC_BUTTON_UP) y -= 1; if (h & WPAD_CLASSIC_BUTTON_DOWN) y += 1; if (h & (WPAD_CLASSIC_BUTTON_A | WPAD_CLASSIC_BUTTON_X | WPAD_CLASSIC_BUTTON_Y)) b |= 1; if (h & WPAD_CLASSIC_BUTTON_B) b |= 2; if (h & WPAD_CLASSIC_BUTTON_MINUS) b |= 8; if (h & WPAD_CLASSIC_BUTTON_PLUS) b |= 4; if (h & WPAD_CLASSIC_BUTTON_HOME) b |= 16; }
      else { if (h & WPAD_BUTTON_UP) x -= 1; if (h & WPAD_BUTTON_DOWN) x += 1; if (h & WPAD_BUTTON_RIGHT) y -= 1; if (h & WPAD_BUTTON_LEFT) y += 1; if (h & WPAD_BUTTON_2) b |= 1; if (h & (WPAD_BUTTON_1 | WPAD_BUTTON_B)) b |= 2; if (h & (WPAD_BUTTON_A | WPAD_BUTTON_MINUS)) b |= 8; } }
    u32 g = PAD_ButtonsHeld(i); if ((g & PAD_TRIGGER_L) && (g & PAD_TRIGGER_R)) vcomb = 1; float gx = PAD_StickX(i) / 72.f, gy = PAD_StickY(i) / 72.f; if (hypotf(gx, gy) > 0.35f) { x += gx; y -= gy; } if (g & PAD_BUTTON_LEFT) x -= 1; if (g & PAD_BUTTON_RIGHT) x += 1; if (g & PAD_BUTTON_UP) y -= 1; if (g & PAD_BUTTON_DOWN) y += 1; if (g & (PAD_BUTTON_A | PAD_BUTTON_X | PAD_BUTTON_Y)) b |= 1; if (g & PAD_BUTTON_B) b |= 2; if (g & PAD_TRIGGER_Z) b |= 8; if (g & PAD_BUTTON_START) b |= 4; }
  *ox = x < -1 ? -1 : x > 1 ? 1 : x; *oy = y < -1 ? -1 : y > 1 ? 1 : y; *ob = b; }
#ifdef AUTOTEST
#include "autotest.h"
#endif
static void fail(int r) { VIDEO_SetNextFramebuffer(conb); VIDEO_Flush(); printf("\n\n   SUPER PEPPE: non riesco a partire (codice %d).\n\n", r); if (r == 1) printf("   Manca il file spos.pak: copia TUTTA la cartella SuperPeppe\n   dentro la cartella apps della scheda SD.\n"); else printf("   Il motivo e' scritto nella cartella SuperPeppe\n"); printf("\n   HOME o Start per uscire.\n"); while (!quit) { float x, y; int b; readpads(&x, &y, &b); if (b & 20) quit = 1; VIDEO_WaitVSync(); } }
static void *game(void *a) { (void)a; { FILE *f = op("spos_video.txt", "r"); int m = -1; if (f) { if (fscanf(f, "%d", &m) != 1) m = -1; fclose(f); } gfx_init(); if (m >= 0) gfx_usemode(m); } int r = core_init(); if (r) { fail(r); return NULL; } char inf[500]; plat_log("motore pronto"); gfx_info(inf, 500); plat_log(inf); u64 t0 = gettime(); int warm = 0, nf = 0; plat_zitto = 1; float vt = 0;
  while (!quit) { float x, y; int b; readpads(&x, &y, &b);
#ifdef AUTOTEST
    autotest(&x, &y, &b);
#endif
    u64 t = gettime(); float dt = ticks_to_microsecs(t - t0) / 1e6f; t0 = t; if (dt > 0.1f || !warm) dt = 1 / 60.f; warm = 1; if (gfx_hz == 60) { int k = (int)(dt * 59.94f + 0.5f); if (k < 1) k = 1; dt = k / 60.f; }
    if (vcomb) { vt += dt; if (vt > 1.5f) { vt = -2; gfx_usemode((gfx_modo + 1) % 3); FILE *f = op("spos_video.txt", "w"); if (f) { fprintf(f, "%d\n", gfx_modo); fclose(f); } gfx_info(inf, 500); plat_log(inf); } x = y = 0; b = 0; } else vt = 0;
#ifdef AUTOTEST
    { static int k; if (++k % 9000 == 0) { gfx_usemode((gfx_modo + 1) % 3); gfx_info(inf, 500); plat_log(inf); } if (k == 3300) quit = 1; }
#endif
    if (nf == 0) plat_log("primo disegno...");
    u64 c0 = gettime(); core_frame(dt, x, y, b); if (nf == 4 || (nf > 4 && nf % 20 == 4 && nf < 130)) { static int ok; if (!ok) { char q[80]; int v = gfx_vivo(); snprintf(q, 80, "tentativo %d: punti disegnati %d", gfx_tent, v); plat_log(q); if (v > 20) ok = 1; else if (nf < 110) gfx_tent = (gfx_tent + 1) % 5; } }
    if (++nf == 1 || nf == 2) { gfx_info(inf, 500); { char q[40]; snprintf(q, 40, "disegni fatti: %d", nf); plat_log(q); } plat_log(inf); } plat_shot = ticks_to_microsecs(gettime() - c0); rumtick((int)(dt * 1000)); if (mon && !MP3Player_IsPlaying()) { MP3Player_Volume(150); MP3Player_PlayBuffer(mp, mpn, NULL); } VIDEO_WaitVSync(); }
  return NULL; }
static void onreset(u32 a, void *b) { (void)a; (void)b; quit = 1; } static void onpower(void) { quit = 1; }
int main(int argc, char **argv) { gfx_video(); GXRModeObj *rm = gfx_mode(); conb = MEM_K0_TO_K1(memalign(32, 640 * 576 * 2 + 32)); CON_Init(conb, 20, 20, rm->fbWidth, rm->xfbHeight, rm->fbWidth * VI_DISPLAY_PIX_SZ); printf("\n\n   SUPER PEPPE - Old-school Soccer\n   %s\n", gfx_modename());
  u32 hi = (u32)SYS_GetArena2Hi() & ~31; big = (uint8_t *)(hi - BIG); SYS_SetArena2Hi(big); SYS_SetResetCallback(onreset); SYS_SetPowerCallback(onpower); WPAD_Init(); PAD_Init(); WPAD_SetDataFormat(WPAD_CHAN_ALL, WPAD_FMT_BTNS_ACC); fatInitDefault(); if (argc > 0 && argv && argv[0]) { char *s = strrchr(argv[0], '/'); if (s && s - argv[0] < 240) { memcpy(dir, argv[0], s - argv[0] + 1); dir[s - argv[0] + 1] = 0; } } ASND_Init(); ASND_Pause(0); MP3Player_Init();
  lwp_t th; static u8 stk[768 * 1024] __attribute__((aligned(32))); LWP_CreateThread(&th, game, NULL, stk, sizeof stk, 64); LWP_JoinThread(th, NULL); gfx_black(); plat_log("uscita: gioco fermo"); for (int i = 0; i < 4; i++) { WPAD_Rumble(i, 0); PAD_ControlMotor(i, PAD_MOTOR_STOP); } plat_zitto = 0; MP3Player_Stop(); for (int i = 0; i < 6; i++) VIDEO_WaitVSync(); plat_log("uscita: musica ferma"); ASND_End(); plat_log("uscita: audio chiuso"); plat_log("uscita: ultimo passo"); fatUnmount("sd"); exit(0); }
