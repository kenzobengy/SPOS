#include <SDL2/SDL.h>
#include <SDL2/SDL_opengl.h>
#include <stdlib.h>
#include <string.h>
#include "gfx.h"
#include "plat.h"
SDL_Window *win; uint8_t *shotbuf; int plat_shot; static uint8_t *big; static size_t bo;
FILE *plat_pak(void) { return fopen("data/spos.pak", "rb"); } void *plat_big(size_t n) { if (!big) big = aligned_alloc(32, 24 << 20); void *p = big + bo; bo += (n + 31) & ~31; if (bo > 24 << 20) puts("BIG FINITO"); return p; } void plat_bigreset(void) { printf("ambiente KB %zu\n", bo / 1024); bo = 0; }
char *plat_load(void) { const char *s = getenv("SET"); return s ? strdup(s) : NULL; } void plat_save(const char *s) { (void)s; }
void snd_play(int ch, const int16_t *b, uint32_t n, int hz, float v, int l) { if (getenv("SNDLOG")) printf("suono ch%d %u hz%d v%.2f\n", ch, n, hz, v); (void)b; (void)l; } void snd_vol(int c, float v) { (void)c; (void)v; } void snd_music(const uint8_t *p, uint32_t n, int on) { (void)p; (void)n; (void)on; }
int plat_batt(void) { const char *b = getenv("BATT"); return b ? atoi(b) : -1; } int plat_gap(void) { return 0; } void plat_note(const char *s) { printf("NOTE %s", s); } void plat_rumble(int m) { (void)m; } static int quit; void plat_quit(void) { quit = 1; } void plat_log(const char *s) { printf("LOG %s\n", s); fflush(stdout); }
// copione: "n:x,y,b" separati da spazi (fotogrammi : leva, tasti); "sNOME" = foto
int main(int ac, char **av) { SDL_Init(SDL_INIT_VIDEO); SDL_GL_SetAttribute(SDL_GL_DEPTH_SIZE, 24); int w = getenv("W43") ? 640 : 854; win = SDL_CreateWindow("spos", 0, 0, w, 480, SDL_WINDOW_OPENGL); SDL_GL_CreateContext(win); gfx_init(); int r = core_init(); if (r) { printf("init %d\n", r); return 1; }
  for (int i = 1; i < ac && !quit; i++) { if (av[i][0] == 's') { uint8_t *p = malloc(w * 480 * 3); shotbuf = p; core_frame(1e-5f, 0, 0, 0); shotbuf = NULL; char f[99]; snprintf(f, 99, "/tmp/w_%s.ppm", av[i] + 1); FILE *o = fopen(f, "wb"); fprintf(o, "P6\n%d 480\n255\n", w); for (int y = 479; y >= 0; y--) fwrite(p + y * w * 3, 1, w * 3, o); fclose(o); free(p); continue; }
    int n = 1, b = 0; float x = 0, y = 0; if (av[i][0] == 'r') { n = atoi(av[i] + 1); for (int k = 0; k < n; k++) { static int c; c++; core_frame(1 / 60.f, (c / 47) % 3 - 1, (c / 31) % 3 - 1, (c % 50) < 8 ? 1 : 0); } continue; } sscanf(av[i], "%d:%f,%f,%d", &n, &x, &y, &b); for (int k = 0; k < n && !quit; k++) core_frame(1 / 60.f, x, y, b); }
  return 0; }
