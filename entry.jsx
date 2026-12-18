// React est EMBARQUÉ dans le paquet depuis la découpe (livraison 1) : il
// faut donc l'importer ici aussi. Avant, `index.html` le chargeait depuis un
// autre site et le posait dans `window.React`, que la compilation du JSX
// trouvait toute seule.
import React from "react";
import { createRoot } from "react-dom/client";
import Petanque from "./App.jsx";
createRoot(document.getElementById("root")).render(<Petanque />);
