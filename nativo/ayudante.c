/* Ayudante del launcher: lo que Node no puede hacer por sí mismo. Solo usa X11 y /dev/input.
     ayudante captura <ventana>   escribe en la salida ancho, alto (uint32) y los píxeles BGRA de esa ventana
     ayudante cierra <ventana>    le pide que se cierre, como con la X; sirve también si está oculta
     ayudante vigila              lee órdenes por la entrada, una por línea:
        puntero 1|0   oculta el puntero sobre las ventanas X11 (los juegos) hasta que se use el ratón o el teclado
        mando         se acaba de usar el mando: el puntero vuelve a ocultarse. Al volver al ratón o al teclado escribe «t» en la salida
        atajo v…      en esas ventanas (las del juego), Shift + Tab ya no llega al juego ni a Steam: escribe «h» en la salida. Sin ventanas, lo suelta
     ayudante lienzo [carpeta]    ventana transparente encima de todo, que no recibe ratón ni teclado ni quita el foco al juego. Lee órdenes
                                  binarias por la entrada (ver lienzo) y escribe líneas en la salida. También retiene los mandos mientras se le
                                  pida, para que lo que se pulse en el menú no llegue al juego. «carpeta» sustituye a /dev/input en las pruebas
   Si el launcher termina, aunque sea de golpe, la entrada se cierra: la ventana desaparece, los mandos se sueltan y el puntero vuelve. */
#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
#include <sched.h>
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <X11/Xatom.h>
#include <X11/keysym.h>
#include <X11/XKBlib.h>
#include <X11/extensions/shape.h>
#include <X11/extensions/XInput2.h>
#include <X11/extensions/Xfixes.h>
#include <X11/extensions/Xrandr.h>
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <linux/input.h>
#include <math.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/ioctl.h>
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

static volatile sig_atomic_t fin = 0; static void salir(int s){ (void)s; fin = 1; }

/* Shift + Tab en una ventana, con Bloq Mayús y Bloq Num puestos o no */
static void atajo(Display *d, Window w, int k, int on){ static const unsigned X[] = { 0, LockMask, Mod2Mask, LockMask | Mod2Mask }; for (int i = 0; i < 4; i++) if (on) XGrabKey(d, k, ShiftMask | X[i], w, True, GrabModeAsync, GrabModeAsync); else XUngrabKey(d, k, ShiftMask | X[i], w); }
static int vigila(void){
  Display *d = XOpenDisplay(NULL); int op = 0, e, r, quiere = 0, oculto = 0, pad = 0, th = 0, na = 0; Window va[16]; double tab = -1e9, mov = 0, t0 = 0; Window raiz = 0;
  struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_handler = salir; sigaction(SIGTERM, &sa, NULL); sigaction(SIGINT, &sa, NULL); sigaction(SIGHUP, &sa, NULL);
  if (d){
    XSetErrorHandler(nada); raiz = DefaultRootWindow(d); int ma = 2, mi = 2, fa = 4, fi = 0;
    if (!XFixesQueryExtension(d, &e, &r) || !XFixesQueryVersion(d, &fa, &fi) || !XQueryExtension(d, "XInputExtension", &op, &e, &r) || XIQueryVersion(d, &ma, &mi) != Success){ XCloseDisplay(d); d = NULL; }
    else {
      unsigned char m[XIMaskLen(XI_LASTEVENT)]; memset(m, 0, sizeof m); XISetMask(m, XI_RawMotion); XISetMask(m, XI_RawButtonPress); XISetMask(m, XI_RawKeyPress);
      XIEventMask em = { XIAllMasterDevices, sizeof m, m }; XISelectEvents(d, raiz, &em, 1); XFlush(d); th = XKeysymToKeycode(d, XK_Tab); XkbSetDetectableAutoRepeat(d, True, NULL);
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
        else if (!strcmp(q, "mando")){ pad = 1; mov = 0; OCULTA; }
        else if (!strncmp(q, "atajo", 5) && d && th){
          for (int i = 0; i < na; i++) atajo(d, va[i], th, 0);
          na = 0; char *c = q + 5, *f; while (na < 16){ Window w = strtoul(c, &f, 16); if (f == c) break; c = f; if (w) atajo(d, va[na++] = w, th, 1); } XFlush(d);
        }
        q = s + 1;
      }
      l = strlen(q); memmove(buf, q, l + 1); if (l > sizeof buf - 2) l = 0;
    }
    while (d && XPending(d)){
      XEvent ev; XNextEvent(d, &ev); XGenericEventCookie *c = &ev.xcookie;
      /* Se suelta el teclado al momento, y la tecla mantenida cuenta una sola vez */
      if (ev.type == KeyPress){ XUngrabKeyboard(d, CurrentTime); XFlush(d); { double t = ahora(); if (t - tab > 700){ puts("h"); fflush(stdout); } tab = t; } continue; } if (ev.type == KeyRelease){ tab = -1e9; continue; }
      if (ev.type != GenericEvent || c->extension != op || !XGetEventData(d, c)) continue;
      if (oculto || pad){
        int usa = c->evtype != XI_RawMotion;                                           /* tecla o botón del ratón */
        if (!usa){
          /* Un roce en la mesa no cuenta: hace falta un movimiento seguido */
          XIRawEvent *w = c->data; double *v = w->raw_values, s = 0; for (int i = 0; i < w->valuators.mask_len * 8 && i < 2; i++) if (XIMaskIsSet(w->valuators.mask, i)) s += fabs(*v++);
          double t = ahora(); if (t - t0 > 400) mov = 0; t0 = t; mov += s; usa = mov > 40;
        }
        if (usa){ ENSENA; mov = 0; if (pad){ pad = 0; puts("t"); fflush(stdout); } }
      }
      XFreeEventData(d, c);
    }
  }
  ENSENA; return 0;
}

static int cierra(const char *s){
  Display *d = XOpenDisplay(NULL); if (!d) return 2; XSetErrorHandler(nada); XEvent e; memset(&e, 0, sizeof e);
  e.xclient.type = ClientMessage; e.xclient.window = strtoul(s, NULL, 0); e.xclient.message_type = XInternAtom(d, "WM_PROTOCOLS", False); e.xclient.format = 32;
  e.xclient.data.l[0] = XInternAtom(d, "WM_DELETE_WINDOW", False); e.xclient.data.l[1] = CurrentTime; XSendEvent(d, e.xclient.window, False, NoEventMask, &e); XSync(d, False); XCloseDisplay(d); return 0;
}

/* ===== Mandos: mientras se retienen, ni el juego ni Steam reciben lo que se pulsa; aquí se traduce a letras para el menú ===== */
#define BIT(m, b) (((m)[(b) / 8] >> ((b) % 8)) & 1)
#define PADS 32
typedef struct { int fd, real, copia, min[ABS_CNT], max[ABS_CNT]; char eje[2]; unsigned char abajo[KEY_CNT / 8 + 1]; } Pad;
static Pad pads[PADS]; static int np = 0;
static void escribe(int fd, int t, int c, int v){ struct input_event e; memset(&e, 0, sizeof e); e.type = t; e.code = c; e.value = v; if (write(fd, &e, sizeof e) < 0) return; }
/* Antes de retenerlo se deja en reposo: si no, el juego seguiría creyendo que hay un botón pulsado o el stick inclinado */
static void reposo(Pad *p){
  unsigned char k[KEY_CNT / 8 + 1], ab[ABS_CNT / 8 + 1]; int algo = 0; memset(k, 0, sizeof k); memset(ab, 0, sizeof ab);
  if (ioctl(p->fd, EVIOCGKEY(sizeof k), k) >= 0) for (int c = BTN_MISC; c < KEY_CNT; c++) if (BIT(k, c)){ escribe(p->fd, EV_KEY, c, 0); algo = 1; }
  if (ioctl(p->fd, EVIOCGBIT(EV_ABS, sizeof ab), ab) < 0) return;
  int rx = BIT(ab, ABS_RX);
  for (int c = ABS_X; c <= ABS_HAT3Y; c++) if (BIT(ab, c)){
    struct input_absinfo a; if (ioctl(p->fd, EVIOCGABS(c), &a) < 0 || a.maximum <= a.minimum) continue; int gatillo = c == ABS_GAS || c == ABS_BRAKE || ((c == ABS_Z || c == ABS_RZ) && rx), hat = c >= ABS_HAT0X;
    if (!(c <= ABS_RZ || gatillo || hat)) continue;
    int q = hat ? 0 : gatillo ? a.minimum : a.minimum + (a.maximum - a.minimum + 1) / 2; if (abs(a.value - q) * 12 > a.maximum - a.minimum){ escribe(p->fd, EV_ABS, c, q); algo = 1; }
  }
  if (algo) escribe(p->fd, EV_SYN, SYN_REPORT, 0);
}
static int retener(const char *dir){
  DIR *d = opendir(dir); struct dirent *e; if (!d) return 0;
  while ((e = readdir(d)) && np < PADS){
    if (strncmp(e->d_name, "event", 5)) continue;
    char f[512]; snprintf(f, sizeof f, "%s/%s", dir, e->d_name); int fd = open(f, O_RDWR | O_NONBLOCK | O_CLOEXEC); if (fd < 0) fd = open(f, O_RDONLY | O_NONBLOCK | O_CLOEXEC); if (fd < 0) continue;
    unsigned char k[KEY_CNT / 8 + 1]; memset(k, 0, sizeof k); int real = ioctl(fd, EVIOCGBIT(EV_KEY, sizeof k), k) >= 0; if (real ? !BIT(k, BTN_SOUTH) : !strcmp(dir, "/dev/input")){ close(fd); continue; }
    Pad *p = &pads[np]; memset(p, 0, sizeof *p); p->fd = fd; for (int c = 0; c < 2; c++){ struct input_absinfo a; if (real && ioctl(fd, EVIOCGABS(c), &a) >= 0){ p->min[c] = a.minimum; p->max[c] = a.maximum; } }
    if (real){ reposo(p); if (ioctl(fd, EVIOCGRAB, 1) < 0){ close(fd); continue; } } else lseek(fd, 0, SEEK_END);
    struct input_id id; p->copia = real && ioctl(fd, EVIOCGID, &id) >= 0 && id.vendor == 0x28de && id.product == 0x11ff; p->real = real; np++;
  }
  closedir(d); return np;
}
static void soltar(void){ for (int i = 0; i < np; i++) if (pads[i].fd >= 0){ ioctl(pads[i].fd, EVIOCGRAB, 0); close(pads[i].fd); } np = 0; }
static int pulsados(void){ int n = 0; for (int i = 0; i < np; i++) for (size_t b = 0; b < sizeof pads[i].abajo; b++) n += pads[i].abajo[b] != 0; return n; }
static void dice(char c, int v){ printf("%c %d\n", c, v); fflush(stdout); }
/* El mando virtual de Steam repite lo que hace el de verdad: se retiene igual, pero solo se le escucha si no hay otro */
static int calla(const Pad *p){ if (p->copia) for (int i = 0; i < np; i++) if (pads[i].fd >= 0 && !pads[i].copia) return 1; return 0; }
/* a b x y · L R · o (Options) · h (Home) · l r u d (cruceta o stick) */
static void leer(Pad *p, int habla){
  struct input_event e[64]; for (;;){
    ssize_t n = read(p->fd, e, sizeof e); if (n < (ssize_t)sizeof *e){ if (n < 0 && (errno == ENODEV || errno == EIO)){ close(p->fd); p->fd = -1; } return; }
    for (size_t i = 0; i < n / sizeof *e; i++){
      int c = e[i].code, v = e[i].value;
      if (e[i].type == EV_KEY && v != 2 && c < KEY_CNT){
        if (v) p->abajo[c / 8] |= 1 << (c % 8); else p->abajo[c / 8] &= ~(1 << (c % 8)); if (!habla) continue;
        char q = c == BTN_SOUTH ? 'a' : c == BTN_EAST ? 'b' : c == BTN_NORTH ? 'x' : c == BTN_WEST ? 'y' : c == BTN_TL ? 'L' : c == BTN_TR ? 'R' : c == BTN_START ? 'o' : c == BTN_MODE || c == KEY_HOMEPAGE ? 'h' : c == BTN_DPAD_LEFT ? 'l' : c == BTN_DPAD_RIGHT ? 'r' : c == BTN_DPAD_UP ? 'u' : c == BTN_DPAD_DOWN ? 'd' : 0; if (q) dice(q, v);
      } else if (e[i].type == EV_ABS && habla && (c == ABS_X || c == ABS_Y || c == ABS_HAT0X || c == ABS_HAT0Y)){
        int y = c == ABS_Y || c == ABS_HAT0Y, s; if (c >= ABS_HAT0X) s = v > 0 ? 1 : v < 0 ? -1 : 0;
        else { double m = p->min[c], M = p->max[c]; if (M <= m) continue; double k = (v - (m + M) / 2) / ((M - m) / 2); s = k > .6 ? 1 : k < -.6 ? -1 : fabs(k) < .4 ? 0 : p->eje[y]; }
        if (s != p->eje[y]){ if (p->eje[y]) dice(y ? p->eje[y] > 0 ? 'd' : 'u' : p->eje[y] > 0 ? 'r' : 'l', 0); p->eje[y] = s; if (s) dice(y ? s > 0 ? 'd' : 'u' : s > 0 ? 'r' : 'l', 1); }
      }
    }
  }
}

/* ===== Lienzo: ventana sin gestor (como un menú), por eso queda encima de los juegos a pantalla completa y nunca les quita el foco =====
   Órdenes: una letra y sus enteros de 32 bits.
     M x y ancho alto [ventana]  la coloca (en la pantalla de esa ventana, si se da; con ancho 0, entera) · P x y ancho alto + píxeles BGRA (color ya multiplicado por alfa)
     N color nivel(0…256) ms   funde los píxeles con ese color liso · F opacidad(0…256) ms   se desvanece hasta ahí
     O ventana 0|1  deja de verse (sin cerrarla ni quitarle el foco) o vuelve a verse
     L ventana ms  espera a que esa ventana ocupe toda la pantalla · G 2|1|0   retiene los mandos y el teclado, solo los mandos, o los suelta · K   suelta solo el teclado · Q   termina
   Respuestas: «lienzo ancho alto», «lleno 1|0», «quieto» (acabó de desvanecerse), «liso» (acabó de fundirse), «mandos n», y las letras de los botones */
/* Teclado con el menú abierto: mientras se retiene, el juego no lo recibe. Las mismas letras que un mando, con un 1 al final; k: Shift + Tab */
static char letra(Display *d, XKeyEvent *e){
  KeySym s = XkbKeycodeToKeysym(d, e->keycode, 0, 0);
  return s == XK_Left ? 'l' : s == XK_Right ? 'r' : s == XK_Up ? 'u' : s == XK_Down ? 'd' : s == XK_Return || s == XK_KP_Enter || s == XK_space ? 'a' : s == XK_Escape || s == XK_BackSpace ? 'b' : s == XK_Tab && (e->state & ShiftMask) ? 'k' : 0;
}
/* Pantalla en la que está ese punto. Con varias, el menú y los avisos se dibujan en la del juego */
static void pantalla(Display *d, Window raiz, int cx, int cy, int *x, int *y, int *an, int *al){
  int n = 0; XRRMonitorInfo *m = XRRGetMonitors(d, raiz, True, &n);
  for (int i = 0; m && i < n; i++) if (cx >= m[i].x && cx < m[i].x + m[i].width && cy >= m[i].y && cy < m[i].y + m[i].height){ *x = m[i].x; *y = m[i].y; *an = m[i].width; *al = m[i].height; break; }
  if (m) XRRFreeMonitors(m);
}
static int lienzo(const char *dir){
  Display *d = XOpenDisplay(NULL); if (!d) return 2; XSetErrorHandler(nada); int sc = DefaultScreen(d), W = DisplayWidth(d, sc), H = DisplayHeight(d, sc); Window raiz = RootWindow(d, sc), w = 0, h; XVisualInfo vi; if (!XMatchVisualInfo(d, sc, 32, TrueColor, &vi)) return 4;
  int an = 0, al = 0, k = 0, k0 = 0, k1 = 0, l = 0, l0 = 0, l1 = 0, suelta = 0, tec = 0; double sT = 0; char abajo[256]; memset(abajo, 0, sizeof abajo); XkbSetDetectableAutoRepeat(d, True, NULL); uint32_t color = 0xff000000u; double t0 = 0, dur = 0, tN = 0, durN = 0, tS = 0, tL = 0, tQ = 0; Window vL = 0; uint32_t *im = NULL, *f = NULL; XImage *xi = NULL; GC g = 0;
  uint8_t cab[32]; size_t lc = 0, falta = 0, van = 0; int32_t *A = (int32_t *)(cab + 4); int px = 0, py = 0, pa = 0, pl = 0; uint8_t *fila = NULL; size_t capF = 0; Pixmap bp = 0; Window vO = 0; Atom opac = XInternAtom(d, "_NET_WM_WINDOW_OPACITY", False);
  signal(SIGPIPE, SIG_IGN); fcntl(0, F_SETFL, fcntl(0, F_GETFL) | O_NONBLOCK);
  #define MEZ(c, k) (((((c) & 0xff00ffu) * (uint32_t)(k) >> 8) & 0xff00ffu) | ((((c) >> 8 & 0xff00ffu) * (uint32_t)(k)) & 0xff00ff00u))
  /* Se monta en un mapa aparte y se copia de una vez: así nunca se ve a medio dibujar. El color liso no necesita mandar píxeles */
  #define PINTA(x, y, a, b) do { if (w && f && (k > 0 || dur > 0)){ if (l > 255 && k > 255){ XSetForeground(d, g, color); XFillRectangle(d, w, g, (x), (y), (a), (b)); } else { for (int j = (y); j < (y) + (b); j++){ uint32_t *o = f + (size_t)j * an, *q = im + (size_t)j * an; for (int i = (x); i < (x) + (a); i++){ uint32_t c = q[i]; if (l) c = l > 255 ? color : MEZ(c, 256 - l) + MEZ(color, l); if (k < 256) c = MEZ(c, k); o[i] = c; } } XPutImage(d, bp, g, xi, (x), (y), (x), (y), (a), (b)); XCopyArea(d, bp, w, g, (x), (y), (a), (b), (x), (y)); } } } while (0)
  for (;;){
    double t = ahora(); int ms = -1;
    if (durN > 0){ double q = (t - tN) / durN; if (q >= 1) q = 1; int n = l0 + (int)lround((l1 - l0) * q); if (n != l){ l = n; if (!(dur > 0)) PINTA(0, 0, an, al); } if (q >= 1){ durN = 0; printf("liso\n"); fflush(stdout); } ms = 12; }
    if (dur > 0){ double q = (t - t0) / dur; if (q >= 1) q = 1; int n = k0 + (int)lround((k1 - k0) * (q * (2 - q))); if (n != k){ k = n; PINTA(0, 0, an, al); } if (q >= 1){ dur = 0; if (!k && w) XUnmapWindow(d, w); printf("quieto\n"); fflush(stdout); } XFlush(d); ms = 12; }
    if (vL){ XWindowAttributes a; int x = 0, y = 0; XSync(d, False); int ok = XGetWindowAttributes(d, vL, &a) && a.map_state == IsViewable && XTranslateCoordinates(d, vL, raiz, 0, 0, &x, &y, &h) && x <= 1 && y <= 1 && x + a.width >= W - 1 && y + a.height >= H - 1; if (!ok) tQ = 0; else if (!tQ) tQ = t; if ((tQ && t - tQ > 260) || t > tL){ printf("lleno %d\n", !!tQ); fflush(stdout); vL = 0; } ms = 30; }
    if (suelta && (!pulsados() || t - tS > 700)){ soltar(); suelta = 0; }
    /* El teclado se devuelve cuando ya no hay teclas pulsadas, para que Shift + Tab no vuelva a contar en el juego */
    if (sT){ if (!memchr(abajo, 1, sizeof abajo) || t - sT > 4000){ XUngrabKeyboard(d, CurrentTime); tec = 0; sT = 0; } else if (ms < 0 || ms > 20) ms = 20; } if (suelta && ms < 0) ms = 20;
    struct pollfd p[2 + PADS]; p[0] = (struct pollfd){ 0, POLLIN, 0 }; p[1] = (struct pollfd){ ConnectionNumber(d), POLLIN, 0 }; for (int i = 0; i < np; i++) { p[2 + i] = (struct pollfd){ pads[i].real ? pads[i].fd : -1, POLLIN, 0 }; if (!pads[i].real && (ms < 0 || ms > 15)) ms = 15; }
    XFlush(d);
    if (!XPending(d) && poll(p, 2 + np, ms) < 0 && errno != EINTR) break;
    for (int i = 0; i < np; i++) if (pads[i].fd >= 0) leer(&pads[i], !suelta && !calla(&pads[i]));
    while (XPending(d)){ XEvent ev; XNextEvent(d, &ev); if (ev.type == Expose && ev.xexpose.count == 0) PINTA(0, 0, an, al);
      if (tec && (ev.type == KeyPress || ev.type == KeyRelease)){ int v = ev.type == KeyPress, c = ev.xkey.keycode & 255; if (abajo[c] == v) continue; abajo[c] = v; char q = letra(d, &ev.xkey); if (q && !sT){ printf("%c %d 1\n", q, v); fflush(stdout); } } }
    for (;;){                                                                      /* órdenes */
      if (falta){ ssize_t n = read(0, fila + van, falta - van); if (n == 0) goto fin; if (n < 0){ if (errno == EAGAIN) break; goto fin; } van += n; if (van < falta) continue;
        if (px >= 0 && py >= 0 && px + pa <= an && py + pl <= al && im){ for (int j = 0; j < pl; j++) memcpy(im + (size_t)(py + j) * an + px, fila + (size_t)j * pa * 4, (size_t)pa * 4); PINTA(px, py, pa, pl); XFlush(d); } falta = van = 0; continue; }
      int nada_mas = 0;                                                            /* cabecera: letra, cuántos enteros, dos ceros; y los enteros */
      while (lc < 4 || lc < 4 + (size_t)cab[1] * 4){
        if (lc >= 4 && cab[1] > 6) goto fin;
        ssize_t n = read(0, cab + lc, (lc < 4 ? 4 : 4 + (size_t)cab[1] * 4) - lc); if (n == 0) goto fin; if (n < 0){ if (errno == EAGAIN){ nada_mas = 1; break; } goto fin; } lc += n;
      }
      if (nada_mas) break;
      if (cab[1] < 6) memset(cab + 4 + cab[1] * 4, 0, 24 - cab[1] * 4);
      lc = 0;
      switch (cab[0]){
        case 'M': {
          XWindowAttributes q; if (XGetWindowAttributes(d, raiz, &q)){ W = q.width; H = q.height; }
          int x = A[0], y = A[1], a = A[2], b = A[3], X = 0, Y = 0, WW = W, HH = H; Window sb = (uint32_t)A[4];
          /* Si el juego no llena la pantalla, se usa la pantalla entera: el menú nunca queda dentro de una ventana pequeña */
          if (sb && XGetWindowAttributes(d, sb, &q) && XTranslateCoordinates(d, sb, raiz, 0, 0, &X, &Y, &h)){ int px0 = 0, py0 = 0, pw = W, ph = H; pantalla(d, raiz, X + q.width / 2, Y + q.height / 2, &px0, &py0, &pw, &ph); if (q.width >= pw - 2 && q.height >= ph - 2){ WW = q.width; HH = q.height; } else { X = px0; Y = py0; WW = pw; HH = ph; } }
          if (a <= 0){ x = X; y = Y; a = WW; b = HH; } else { x = X + (WW - a) / 2; y = Y + HH - b - A[1]; }
          if (a > 8000 || b > 8000 || b < 1) break;
          if (!w){
            XSetWindowAttributes sa; memset(&sa, 0, sizeof sa); sa.override_redirect = True; sa.event_mask = ExposureMask; sa.colormap = XCreateColormap(d, raiz, vi.visual, AllocNone); w = XCreateWindow(d, raiz, x, y, a, b, 0, 32, InputOutput, vi.visual, CWOverrideRedirect | CWColormap | CWBackPixel | CWBorderPixel | CWEventMask, &sa);
            Atom t1 = XInternAtom(d, "_NET_WM_WINDOW_TYPE_NOTIFICATION", False); XChangeProperty(d, w, XInternAtom(d, "_NET_WM_WINDOW_TYPE", False), XA_ATOM, 32, PropModeReplace, (unsigned char *)&t1, 1); XStoreName(d, w, dir[0] == '-' ? "Aviso del launcher" : "Menú del launcher");
            XserverRegion nadie = XFixesCreateRegion(d, NULL, 0); XFixesSetWindowShapeRegion(d, w, ShapeInput, 0, 0, nadie); g = XCreateGC(d, w, 0, NULL);
          } else XMoveResizeWindow(d, w, x, y, a, b);
          if (a != an || b != al){ if (xi){ xi->data = NULL; XDestroyImage(xi); } free(im); free(f); if (bp) XFreePixmap(d, bp); an = a; al = b; bp = XCreatePixmap(d, w, an, al, 32); im = calloc((size_t)an * al, 4); f = calloc((size_t)an * al, 4); if (!im || !f) goto fin; xi = XCreateImage(d, vi.visual, 32, ZPixmap, 0, (char *)f, an, al, 32, 0); }
          PINTA(0, 0, an, al); printf("lienzo %d %d\n", an, al); fflush(stdout); break; }
        case 'P': { px = A[0]; py = A[1]; pa = A[2]; pl = A[3]; if (pa < 1 || pl < 1 || pa > 8000 || pl > 8000) goto fin; falta = (size_t)pa * pl * 4; van = 0; if (falta > capF){ free(fila); fila = malloc(capF = falta); if (!fila) goto fin; } break; }
        case 'N': color = 0xff000000u | (uint32_t)A[0]; l0 = l; l1 = A[1] < 0 ? 0 : A[1] > 256 ? 256 : A[1]; tN = ahora(); durN = A[2] > 0 ? A[2] : 1; break;
        case 'F': if (w && A[0] > 0){ XMapRaised(d, w); PINTA(0, 0, an, al); } k0 = k; k1 = A[0] < 0 ? 0 : A[0] > 256 ? 256 : A[0]; t0 = ahora(); dur = A[1] > 0 ? A[1] : 1; break;
        case 'L': vL = (uint32_t)A[0]; tL = ahora() + A[1]; tQ = 0; if (!vL){ printf("lleno 0\n"); fflush(stdout); } break;
        case 'O': vO = (uint32_t)A[0]; if (vO && !A[1]){ unsigned long z = 0; XChangeProperty(d, vO, opac, XA_CARDINAL, 32, PropModeReplace, (unsigned char *)&z, 1); } else if (vO){ XDeleteProperty(d, vO, opac); vO = 0; } XSync(d, False); printf("visto\n"); fflush(stdout); break;
        case 'G': if (A[0]){ if (suelta){ soltar(); suelta = 0; } if (!np) retener(dir);
          /* Justo después del atajo, el teclado puede seguir ocupado un instante */
          sT = 0; for (int i = 0; A[0] > 1 && !tec && i < 12; i++){ if (XGrabKeyboard(d, raiz, False, GrabModeAsync, GrabModeAsync, CurrentTime) == GrabSuccess) tec = 1; else usleep(20000); }
          { char m[32]; XQueryKeymap(d, m); for (int i = 0; i < 256; i++) abajo[i] = tec && (m[i / 8] >> (i % 8) & 1); } printf("mandos %d %d\n", np, tec); fflush(stdout); } else { if (tec) sT = ahora(); if (np){ suelta = 1; tS = ahora(); } } break;
        case 'K': if (tec) sT = ahora(); break;
        case 'Q': goto fin;
        default: goto fin;
      }
    }
  }
fin:
  if (vO) XDeleteProperty(d, vO, opac);
  soltar(); if (w) XDestroyWindow(d, w); XCloseDisplay(d); return 0;
}

/* abre <programa> <argumentos…>: lo abre sin que herede los archivos y conexiones que el launcher tiene abiertos (Electron no los cierra),
   y con prioridad normal. Si los heredara, el sistema creería que el launcher sigue en marcha después de cerrarlo */
static int abre(char **v){
  int m = (int)sysconf(_SC_OPEN_MAX); if (m < 256 || m > 65536) m = 65536; for (int f = 3; f < m; f++) close(f);
  if (getpriority(PRIO_PROCESS, 0) < 0) setpriority(PRIO_PROCESS, 0, 0);
  execvp(v[0], v); return 127;
}
/* ¿Se pueden crear espacios de nombres de usuario que sirvan? Es lo que pide el aislamiento de Chromium. Ubuntu deja crearlos, pero sin permisos
   dentro: por eso se prueba también a crear otro desde el primero. Como root, Chromium no se aísla */
static int aislado(void){ return geteuid() == 0 || unshare(CLONE_NEWUSER) || unshare(CLONE_NEWPID | CLONE_NEWNET); }
int main(int c, char **v){
  if (c == 2 && !strcmp(v[1], "aislado")) return aislado();
  if (c > 2 && !strcmp(v[1], "abre")) return abre(v + 2);
  if (c == 3 && !strcmp(v[1], "cierra")) return cierra(v[2]);
  if ((c == 2 || c == 3) && !strcmp(v[1], "lienzo")) return lienzo(c == 3 ? v[2] : "/dev/input");
  if (c == 3 && !strcmp(v[1], "captura")) return captura(v[2]);
  if (c == 2 && !strcmp(v[1], "vigila")) return vigila();
  return 1;
}
