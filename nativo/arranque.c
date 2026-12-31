/* Primer programa del AppImage. Lleva dentro el arranque estático de AppImage (RUNTIME) y decide cómo usarlo: si el sistema puede montar la imagen
   con FUSE, la monta, que es lo rápido; si no, pide que la extraiga en una carpeta temporal. El arranque original, sin FUSE, solo da un error en la
   terminal. Se compila estático: no depende de nada del sistema. */
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <ftw.h>
#include <limits.h>
#include <poll.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>
__asm__(".section .rodata\n.global rt\n.balign 16\nrt:\n.incbin \"" RUNTIME "\"\n.global rtf\nrtf:\n.byte 0\n.previous\n");
extern const char rt[], rtf[]; extern char **environ;
static char yo[PATH_MAX], pro[64];
/* Monta la imagen de prueba: el arranque escribe la carpeta y espera a que lo cierren */
static int monta(void){
  int p[2]; if (pipe2(p, O_CLOEXEC)) return 0; pid_t h = fork(); if (h < 0) return 0;
  if (!h){ int n = open("/dev/null", O_RDWR); dup2(n, 0); dup2(p[1], 1); dup2(n, 2); setpgid(0, 0); char *a[] = { yo, "--appimage-mount", 0 }; execve(pro, a, environ); _exit(127); }
  close(p[1]); struct pollfd q = { p[0], POLLIN, 0 }; char b[PATH_MAX]; int n = poll(&q, 1, 8000) > 0 ? (int)read(p[0], b, sizeof b) : 0, ok = n > 1 && b[0] == '/', s;
  kill(h, SIGTERM); for (int i = 0; i < 100 && !waitpid(h, &s, WNOHANG); i++){ usleep(20000); if (i == 98) kill(h, SIGKILL); } close(p[0]); return ok;
}
static int borra(const char *f, const struct stat *s, int t, struct FTW *w){ (void)s; (void)t; (void)w; remove(f); return 0; }
static pid_t hijo; static void pasa(int s){ if (hijo > 0) kill(hijo, s); }
/* Extraído ocupa unos 300 MB y el arranque de AppImage no siempre los borra: se hace en una carpeta propia, que se quita al terminar */
static int extrae(char **v){
  char d[PATH_MAX]; const char *t = getenv("TMPDIR"); snprintf(d, sizeof d, "%s/launcher-videojuegos-XXXXXX", t && *t ? t : "/tmp"); if (!mkdtemp(d)){ perror("arranque"); return 1; }
  setenv("LAUNCHER_TMP0", t ? t : "", 1); setenv("TMPDIR", d, 1); setenv("APPIMAGE_EXTRACT_AND_RUN", "1", 1);
  hijo = fork(); if (hijo < 0) return 1; if (!hijo){ execve(pro, v, environ); _exit(127); }
  signal(SIGTERM, pasa); signal(SIGINT, pasa); signal(SIGHUP, pasa); int s = 0; while (waitpid(hijo, &s, 0) < 0 && errno == EINTR); hijo = 0; nftw(d, borra, 16, FTW_DEPTH | FTW_PHYS); return WIFEXITED(s) ? WEXITSTATUS(s) : 128 + WTERMSIG(s);
}
int main(int c, char **v){
  ssize_t n = readlink("/proc/self/exe", yo, sizeof yo - 1); if (n <= 0) return 1; yo[n] = 0; setenv("TARGET_APPIMAGE", yo, 1);
  int f = memfd_create("arranque", 0); size_t t = (size_t)(rtf - rt), k = 0; if (f < 0) return 1; while (k < t){ ssize_t w = write(f, rt + k, t - k); if (w <= 0) return 1; k += (size_t)w; }
  /* Un archivo abierto para escribir no se puede ejecutar: se abre otra vez para leer */
  snprintf(pro, sizeof pro, "/proc/self/fd/%d", f); int g = open(pro, O_RDONLY); if (g < 0) return 1; close(f); snprintf(pro, sizeof pro, "/proc/self/fd/%d", g);
  int pide = 0; for (int i = 1; i < c; i++) if (!strncmp(v[i], "--appimage-", 11)) pide = 1;
  if (!pide && !getenv("APPIMAGE_EXTRACT_AND_RUN") && !monta()){ fprintf(stderr, "Sin FUSE: se extrae en una carpeta temporal.\n"); return extrae(v); }
  execve(pro, v, environ); perror("arranque"); return 127;
}
