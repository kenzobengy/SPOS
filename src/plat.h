#pragma once
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
FILE *plat_pak(void); void *plat_big(size_t n); void plat_bigreset(void); // memoria per gli ambienti
char *plat_load(void); void plat_save(const char *s); void plat_note(const char *s); int plat_batt(void); int plat_gap(void); // carica 0-100, -1 non si sa, -2 staccato; ms massimi senza segnale
void snd_play(int ch, const int16_t *be, uint32_t bytes, int hz, float vol, int loop); void snd_vol(int ch, float v); void snd_music(const uint8_t *mp3, uint32_t n, int on); // ch 0 = brusio, 1-2 pubblico, 3.. effetti
void plat_rumble(int ms); void plat_quit(void); void plat_log(const char *s); extern int plat_shot;
int core_init(void); void core_frame(float dt, float x, float y, int b); extern int core_scan;
