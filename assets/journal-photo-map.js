(() => {
  const container = document.querySelector(".photoLocationsMap");
  if (!container || !window.L) return;

  function showMap() {
    // A blocked Leaflet stylesheet can leave the script available but its map unusable.
    const pane = document.createElement("span");
    pane.className = "leaflet-pane";
    container.append(pane);
    const hasMapStyles = getComputedStyle(pane).position === "absolute";
    pane.remove();
    if (!hasMapStyles) return;

    const panel = container.querySelector("#loMap");
    const fallback = container.querySelector(".photoMapFallback");
    const links = [...fallback.querySelectorAll("a")];
    const positions = links.map(link => {
      const params = new URL(link.href).searchParams;
      return [Number(params.get("mlat")), Number(params.get("mlon"))];
    });

    container.classList.add("photoMapLoading");
    panel.hidden = false;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const map = L.map(panel, {
      scrollWheelZoom: false, zoomControl: false,
      zoomAnimation: animate, fadeAnimation: animate, markerZoomAnimation: animate
    });
    // Leaflet's default pin extends 41px above its geographic point.
    const overview = { paddingTopLeft: [30, 48], paddingBottomRight: [30, 30], animate: false };
    map.fitBounds(positions, overview);

    let fittingOverview = false;
    function fitIfClipped() {
      const safeArea = L.bounds(overview.paddingTopLeft, map.getSize().subtract(overview.paddingBottomRight));
      if (positions.every(position => safeArea.contains(map.latLngToContainerPoint(position)))) return;
      fittingOverview = true;
      map.fitBounds(positions, overview);
      fittingOverview = false;
    }
    map.on("resize", fitIfClipped);
    map.on("movestart", () => {
      // A visitor who has panned or zoomed now controls the view.
      if (!fittingOverview) map.off("resize", fitIfClipped);
    });
    L.control.zoom({
      zoomInTitle: container.dataset.zoomIn,
      zoomOutTitle: container.dataset.zoomOut
    }).addTo(map);

    links.forEach((link, i) => {
      const name = link.textContent.trim();
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = name;
      popup.append(title, document.createElement("br"), link.dataset.hint);
      L.marker(positions[i], { alt: name, title: name }).bindPopup(popup).addTo(map);
    });

    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    tiles.on("tileerror", event => event.tile.classList.add("photoMapTileError"));
    tiles.on("tileload", event => event.tile.classList.remove("photoMapTileError"));
    tiles.on("load", () => {
      const layer = tiles.getContainer();
      const missingTiles = layer.querySelector(".photoMapTileError");
      container.classList.remove("photoMapLoading");
      if (missingTiles || !fallback.contains(document.activeElement)) {
        fallback.hidden = !missingTiles;
      }
      if (missingTiles && !layer.querySelector(".leaflet-tile-loaded")) {
        panel.hidden = true;
        // Let Leaflet finish its tile-load event before detaching the layer.
        queueMicrotask(() => map.remove());
      }
    });
    tiles.addTo(map);
    // Leaflet renders its own prefix and the tile attribution after load.
    panel.querySelectorAll('.leaflet-control-attribution a[href]').forEach(link => {
      link.target = '_blank';
      link.relList.add('noopener');
      link.setAttribute('aria-describedby', 'loTabHint');
    });
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      showMap();
    }, { rootMargin: "600px 0px" });
    observer.observe(container);
  } else {
    showMap();
  }
})();
