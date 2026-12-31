#pragma once
#include <stdint.h>
#include <stddef.h>
typedef float M34[3][4];
enum { FMT_BODY = 0, FMT_KIT = 1, FMT_HEAD = 2, FMT_STATIC = 4 };
enum { BL_NONE = 0, BL_ALPHA = 1, BL_ADD = 2 };
typedef struct Tex Tex;
void gfx_init(void); int gfx_wide(void);
void gfx_begin(void); void gfx_end(int scan);
void gfx_viewport(float x, float w, float vw);              // parte dello schermo per il campo
void gfx_proj(float sx, float sy, float n, float f, int ortho);
void gfx_mtx(const M34 mv, const M34 nr);                   // nr = solo rotazione
void gfx_light(float x, float y, float z, float amb, float dif); // direzione nello spazio della telecamera
void gfx_mat(uint32_t rgba, int lit, int vcol, Tex *t, int blend, int zt, int zw, int cull); // cull: 0 no, 1 dietro, 2 davanti
void gfx_dl(const void *dl, uint32_t size, int fmt);
void gfx_2d(float vw); void gfx_area(float l, float t, float r, float b); void gfx_screen(int dw, int dx); // larghezza e posizione rispetto alla misura base
// // margini in punti di 640x480
void gfx_quad2(const float *xy, const float *uv, uint32_t rgba, Tex *t, int font);
void gfx_tri2(const float *xy, int n, uint32_t rgba);       // ventaglio
void gfx_quad3(const float *xyz, uint32_t rgba, Tex *t, int blend, int ztest); void gfx_quad3uv(const float *xyz, const float *uv, uint32_t rgba, Tex *t, int blend, int ztest); void gfx_clear(uint32_t rgb); void gfx_quad3z(const float *xyz, uint32_t rgba); void gfx_inset(float x, float y, float w, float h, float vw); void gfx_batch(int n, uint32_t rgba, Tex *t, int ztest); void gfx_bq(const float *xyz); void gfx_bend(void);
Tex *gfx_tex(const uint8_t *entry); void gfx_texfree(Tex *t);
static inline uint32_t be32(const void *p) { const uint8_t *b = p; return (uint32_t)b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]; }
static inline uint16_t be16(const void *p) { const uint8_t *b = p; return b[0] << 8 | b[1]; }
static inline float bef(const void *p) { union { uint32_t u; float f; } x; x.u = be32(p); return x.f; }
