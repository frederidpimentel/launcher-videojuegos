/* Ayudante del launcher: lo que Node no puede hacer por sí mismo. Solo usa X11 y señales sobre los procesos que se le indican.
     ayudante captura <ventana>   escribe en la salida ancho, alto (uint32) y los píxeles BGRA de esa ventana
     ayudante cierra <ventana>    le pide que se cierre, como con la X; sirve también si está oculta
     ayudante aviso <ancho> <alto> <ms> [ventana]   lee de la entrada esos píxeles BGRA (color ya multiplicado por alfa) y los enseña abajo,
                                  centrados sobre esa ventana, sin recibir ratón ni teclado; termina al desaparecer
     ayudante vigila              lee órdenes por la entrada, una por línea:
        puntero 1|0   oculta el puntero sobre las ventanas X11 (los juegos) hasta que se use el ratón o el teclado
        mando         se acaba de usar el mando: el puntero vuelve a ocultarse
        parar p1 p2…  detiene esos procesos
        seguir        los reanuda
   Si el launcher termina, aunque sea de golpe, la entrada se cierra: se reanuda todo y el puntero vuelve. */
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <X11/Xatom.h>
#include <X11/extensions/shape.h>
#include <X11/extensions/XInput2.h>
#include <X11/extensions/Xfixes.h>
#include <math.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/resource.h>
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

static int cierra(const char *s){
  Display *d = XOpenDisplay(NULL); if (!d) return 2; XSetErrorHandler(nada); XEvent e; memset(&e, 0, sizeof e);
  e.xclient.type = ClientMessage; e.xclient.window = strtoul(s, NULL, 0); e.xclient.message_type = XInternAtom(d, "WM_PROTOCOLS", False); e.xclient.format = 32;
  e.xclient.data.l[0] = XInternAtom(d, "WM_DELETE_WINDOW", False); e.xclient.data.l[1] = CurrentTime; XSendEvent(d, e.xclient.window, False, NoEventMask, &e); XSync(d, False); XCloseDisplay(d); return 0;
}

/* Aviso sobre el juego: ventana sin gestor (como un menú), por eso queda encima de los juegos a pantalla completa */
static int aviso(int an, int al, int ms, const char *sobre){
  if (an < 1 || al < 1 || an > 4000 || al > 2000) return 1;
  size_t tam = (size_t)an * al * 4, l = 0; uint8_t *im = malloc(tam), *f = malloc(tam);
  if (!im || !f) return 2;
  while (l < tam){ ssize_t k = read(0, im + l, tam - l); if (k <= 0) return 3; l += k; }
  Display *d = XOpenDisplay(NULL); if (!d) return 2; XSetErrorHandler(nada); int sc = DefaultScreen(d); Window raiz = RootWindow(d, sc), h; XVisualInfo vi; if (!XMatchVisualInfo(d, sc, 32, TrueColor, &vi)) return 4;
  int x0 = 0, y0 = 0, W = DisplayWidth(d, sc), H = DisplayHeight(d, sc); XWindowAttributes a; Window sb = sobre ? strtoul(sobre, NULL, 0) : 0;
  if (sb && XGetWindowAttributes(d, sb, &a) && a.width > an){ XTranslateCoordinates(d, sb, raiz, 0, 0, &x0, &y0, &h); W = a.width; H = a.height; }
  XSetWindowAttributes sa; memset(&sa, 0, sizeof sa); sa.override_redirect = True; sa.colormap = XCreateColormap(d, raiz, vi.visual, AllocNone); int x = x0 + (W - an) / 2, y = y0 + H - al - H / 18;
  Window w = XCreateWindow(d, raiz, x, y, an, al, 0, 32, InputOutput, vi.visual, CWOverrideRedirect | CWColormap | CWBackPixel | CWBorderPixel, &sa);
  Atom t = XInternAtom(d, "_NET_WM_WINDOW_TYPE_NOTIFICATION", False); XChangeProperty(d, w, XInternAtom(d, "_NET_WM_WINDOW_TYPE", False), XA_ATOM, 32, PropModeReplace, (unsigned char *)&t, 1); XStoreName(d, w, "Aviso del launcher");
  XserverRegion nadie = XFixesCreateRegion(d, NULL, 0); XFixesSetWindowShapeRegion(d, w, ShapeInput, 0, 0, nadie);
  GC g = XCreateGC(d, w, 0, NULL); XImage *xi = XCreateImage(d, vi.visual, 32, ZPixmap, 0, (char *)f, an, al, 32, 0); memset(f, 0, tam); XMapRaised(d, w); double t0 = ahora(); const double E = 240, S = 260;
  for (int quieto = 0;;){
    double q = ahora() - t0, k = q < E ? q / E : q > ms - S ? (ms - q) / S : 1; if (q >= ms) break; if (k < 0) k = 0; k = 1 - (1 - k) * (1 - k);
    if (k < 1 || !quieto){ int m = (int)(k * 256); for (size_t i = 0; i < tam; i++) f[i] = (uint8_t)((im[i] * m) >> 8); XMoveWindow(d, w, x, y + (int)((1 - k) * 22)); XPutImage(d, w, g, xi, 0, 0, 0, 0, an, al); XRaiseWindow(d, w); XSync(d, True); quieto = k >= 1; }
    usleep(k < 1 ? 16000 : 60000);
  }
  XDestroyWindow(d, w); XCloseDisplay(d); return 0;
}

/* abre <programa> <argumentos…>: lo abre sin que herede los archivos y conexiones que el launcher tiene abiertos (Electron no los cierra),
   y con prioridad normal. Si los heredara, el sistema creería que el launcher sigue en marcha después de cerrarlo */
static int abre(char **v){
  int m = (int)sysconf(_SC_OPEN_MAX); if (m < 256 || m > 65536) m = 65536; for (int f = 3; f < m; f++) close(f);
  if (getpriority(PRIO_PROCESS, 0) < 0) setpriority(PRIO_PROCESS, 0, 0);
  execvp(v[0], v); return 127;
}
int main(int c, char **v){
  if (c > 2 && !strcmp(v[1], "abre")) return abre(v + 2);
  if (c == 3 && !strcmp(v[1], "cierra")) return cierra(v[2]);
  if ((c == 5 || c == 6) && !strcmp(v[1], "aviso")) return aviso(atoi(v[2]), atoi(v[3]), atoi(v[4]), c == 6 ? v[5] : NULL);
  if (c == 3 && !strcmp(v[1], "captura")) return captura(v[2]);
  if (c == 2 && !strcmp(v[1], "vigila")) return vigila();
  return 1;
}
