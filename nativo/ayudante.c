/* Ayudante del launcher: lo que Node no puede hacer por sí mismo. Solo usa X11 y señales sobre los procesos que se le indican.
     ayudante captura <ventana>   escribe en la salida ancho, alto (uint32) y los píxeles BGRA de esa ventana
     ayudante vigila              lee órdenes por la entrada, una por línea:
        puntero 1|0   oculta el puntero sobre las ventanas X11 (los juegos) hasta que se use el ratón o el teclado
        mando         se acaba de usar el mando: el puntero vuelve a ocultarse
        parar p1 p2…  detiene esos procesos
        seguir        los reanuda
   Si el launcher termina, aunque sea de golpe, la entrada se cierra: se reanuda todo y el puntero vuelve. */
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <X11/extensions/XInput2.h>
#include <X11/extensions/Xfixes.h>
#include <math.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

static int nada(Display *d, XErrorEvent *e){ (void)d; (void)e; return 0; }
static double ahora(void){ struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }

static int captura(const char *s){
  Display *d = XOpenDisplay(NULL); if (!d) return 2; XSetErrorHandler(nada);
  Window w = strtoul(s, NULL, 0); XWindowAttributes a; if (!XGetWindowAttributes(d, w, &a) || a.map_state != IsViewable) return 3;
  XImage *im = XGetImage(d, w, 0, 0, a.width, a.height, AllPlanes, ZPixmap); if (!im || im->bits_per_pixel != 32) return 4;
  uint32_t t[2] = { (uint32_t)a.width, (uint32_t)a.height }; fwrite(t, 4, 2, stdout);
  for (int y = 0; y < a.height; y++){
    uint32_t *f = (uint32_t *)(im->data + (size_t)y * im->bytes_per_line); for (int x = 0; x < a.width; x++) f[x] |= 0xff000000u;
    fwrite(f, 4, a.width, stdout);
  }
  return fflush(stdout) ? 5 : 0;
}

#define MAX 2048
static pid_t par[MAX]; static int n = 0;
static void seguir(void){ for (int i = 0; i < n; i++) kill(par[i], SIGCONT); n = 0; }
static volatile sig_atomic_t fin = 0; static void salir(int s){ (void)s; fin = 1; }

static int vigila(void){
  Display *d = XOpenDisplay(NULL); int op = 0, e, r, quiere = 0, oculto = 0; double mov = 0, t0 = 0; Window raiz = 0;
  struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_handler = salir; sigaction(SIGTERM, &sa, NULL); sigaction(SIGINT, &sa, NULL); sigaction(SIGHUP, &sa, NULL);
  if (d){
    XSetErrorHandler(nada); raiz = DefaultRootWindow(d); int ma = 2, mi = 2, fa = 4, fi = 0;
    if (!XFixesQueryExtension(d, &e, &r) || !XFixesQueryVersion(d, &fa, &fi) || !XQueryExtension(d, "XInputExtension", &op, &e, &r) || XIQueryVersion(d, &ma, &mi) != Success){ XCloseDisplay(d); d = NULL; }
    else {
      unsigned char m[XIMaskLen(XI_LASTEVENT)]; memset(m, 0, sizeof m); XISetMask(m, XI_RawMotion); XISetMask(m, XI_RawButtonPress); XISetMask(m, XI_RawKeyPress);
      XIEventMask em = { XIAllMasterDevices, sizeof m, m }; XISelectEvents(d, raiz, &em, 1); XFlush(d);
    }
  }
  char buf[16384]; size_t l = 0;
#define OCULTA do { if (d && quiere && !oculto){ XFixesHideCursor(d, raiz); XFlush(d); oculto = 1; mov = 0; } } while (0)
#define ENSENA do { if (d && oculto){ XFixesShowCursor(d, raiz); XFlush(d); oculto = 0; } } while (0)
  while (!fin){
    struct pollfd p[2] = { { 0, POLLIN, 0 }, { d ? ConnectionNumber(d) : -1, POLLIN, 0 } };
    if (!(d && XPending(d)) && poll(p, 2, -1) < 0) continue;
    if (p[0].revents){
      ssize_t k = read(0, buf + l, sizeof buf - 1 - l); if (k <= 0) break; l += k; buf[l] = 0; char *q = buf, *s;
      while ((s = strchr(q, '\n'))){
        *s = 0;
        if (!strncmp(q, "puntero ", 8)){ quiere = q[8] == '1'; if (quiere) OCULTA; else ENSENA; }
        else if (!strcmp(q, "mando")) OCULTA;
        else if (!strcmp(q, "seguir")) seguir();
        else if (!strncmp(q, "parar", 5)) for (char *t = strtok(q + 5, " "); t; t = strtok(NULL, " ")){ long v = atol(t); if (v > 1 && n < MAX && kill((pid_t)v, SIGSTOP) == 0) par[n++] = (pid_t)v; }
        q = s + 1;
      }
      l = strlen(q); memmove(buf, q, l + 1); if (l > sizeof buf - 2) l = 0;
    }
    while (d && XPending(d)){
      XEvent ev; XNextEvent(d, &ev); XGenericEventCookie *c = &ev.xcookie; if (ev.type != GenericEvent || c->extension != op || !XGetEventData(d, c)) continue;
      if (oculto){
        if (c->evtype != XI_RawMotion) ENSENA;                                         /* tecla o botón del ratón */
        else {
          /* Un roce en la mesa no cuenta: hace falta un movimiento seguido */
          XIRawEvent *w = c->data; double *v = w->raw_values, s = 0; for (int i = 0; i < w->valuators.mask_len * 8 && i < 2; i++) if (XIMaskIsSet(w->valuators.mask, i)) s += fabs(*v++);
          double t = ahora(); if (t - t0 > 400) mov = 0; t0 = t; mov += s; if (mov > 40) ENSENA;
        }
      }
      XFreeEventData(d, c);
    }
  }
  seguir(); ENSENA; return 0;
}

int main(int c, char **v){
  if (c == 3 && !strcmp(v[1], "captura")) return captura(v[2]);
  if (c == 2 && !strcmp(v[1], "vigila")) return vigila();
  return 1;
}
