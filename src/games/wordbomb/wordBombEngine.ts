export type WordBombLang = 'es' | 'en' | 'both';

export interface WordBombPrompt {
  fragment: string;
  length: 1 | 2 | 3;
  matchCount: number;
  examples: string[];
}

export interface WordValidationResult {
  valid: boolean;
  normalized: string;
  reason?: 'empty' | 'too_short' | 'missing_fragment' | 'already_used' | 'not_in_dict';
  matchedLang?: 'es' | 'en';
  matchIndex?: number;
}

// Curated high-frequency Spanish & English word banks (normalized a-z, 3+ letters).
// Includes everyday nouns, verbs, adjectives, nature, tech, music, and cognitive terms
// so players can freely type what comes to mind without hitting artificial gaps.
const ES_RAW = `
aba abaco abajo abeja abierto abismo abogado abonar abordar abrazar abrigo abril abrir abuela abuelo
acabar academia acaso acceso accion aceite acelerar acento aceptar acerca acero acertar acido aclarar
acoger acompana acordar acortar acostar actitud activar activo actor actriz actual actuar acuerdo acumular
acusar adaptar ademas adentro adherir adios adivinar admirar admitir adoptar adorar adquirir adorno adulto
aereo afectar afilar afirmar afligir afortunado afuera agarrar agenda agente agitar agosto agotar agradar
agregar agrio agrupar agua aguacate aguantar agudo aguila aguja agujero ahorrar aire aislar ajedrez
ajeno ajo ajustar alabar alambre alargar alarma alba albergue album alcalde alcanzar alcohol aldea
alegrar alegre alegria alejar aleman alentar alerta aleta alfabeto alfombra algebra algo algodon alguien
algun aliento alimentar alimento aliviar alla alli alma almacen almirante almendra almuerzo alojar alquilar
alrededor altar alterar alternar alto altura alumbrar alumno alzar amable amado amanecer amante amar
amargo amarillo amarrar ambiente ambito ambos amenaza amenazar amigo amistad amo amor amparo ampliar
amplio ampolla analizar analisis ancho anciano ancla andar anden andino anfora angel angosto angulo
anillo animar animal animo aniversario anoche anónimo anotar ansia antes antiguo antojo anual anular
anunciar anuncio anzuelo anadir ano apacible apagar aparato aparecer aparente apartar aparte apasionado
apegar apelar apellido apenas apertura apetito aplastar aplaudir aplicar apoyo apoyar aprender apretar
aprobar aprovechar apuntar apurar apuro aquel aqui arado arana arbol arbusto arca archivo arco
arder ardilla ardor area arena argumento arido arma armar armario armonia aro aroma arpa
arqueo arrancar arrastrar arreglar arreglo arriba arriesgar arrojar arroz arruga arte arteria articulo
artista asado asaltar ascender asegurar asentar asi asiento asilo asimilar asistir asomar asombro
aspecto aspero aspirar astro asunto asumir asustar atacar ataque atar atencion atender atento
aterrizar atleta atmosfera atomo atorar atracar atraer atras atravesar atrever atributo atril atroz
audaz audio audicion auditorio aula aumentar aumento aun aunque aura aurora ausente auto autor
autobus automata autopista autorizar avance avanzar ave avellana avena avenida aventura averia averiguar
avestruz avion avisar aviso avispa ayer ayuda ayudar ayuno azahar azar azotar azucar azul
baba babosa bacalao bachiller bacteria baden bagaje bailar baile bajar bajo bala balance
balanza balcon balde baldosa ballena ballet balon balsa balsamo bambu banco banda bandera bandido
banquete banar bano baraja barato barba barbaro barco barda barniz barra barranco barrer barril
barrio barro barrote basar base basico bastante bastar baston basura batalla batallon batear
bateria batir baul bautizo bazar beber bebida beca beige beisbol belico belleza bello
bendecir beneficio bengala berenjena berro besar beso bestia biblia biblioteca bicicleta bicho bien
bienestar biftec bigote billete biologia biombo bisagra bisonte bisturi bizcocho blanco blando blanquear
bloque bloquear blusa bobina bobo boca bocadillo boceto bocina boda bodega boina bola
boleto boliche boligrafo bolsa bolso bomba bombilla bombo bondad bonito bono borde bordar
bordo borrar borrasca bosque bostezar bota botar botella botica botin boton boveda boxeo
brasa bravo brazo brecha breve brebaje brida brigada brillar brillo brincar brinco brindar
brisa brocha broche broma bronce bronco brotar brote bruja brujula bruma brusco brutal
bruto bucle buceo budin bueno buey bufanda bufete buho buitre bujia bulto buque
burbuja burdel burdo burla burlar burro buscar busto butaca buzon
cabal caballa caballero caballo cabana cabecear cabello caber cabeza cabida cabina cable cabo
cabra cacao caceria cacha cachete cacharro cachorro cada cadaver cadena cadera cadete caer
cafe cafetera caida caiman caja cajero cajon cal calabaza calamar calambre calar calavera
calcar calcetin calcular calculo caldear caldera caldo calendario calentar calidad calido calificar
calina callar calle callejon calma calmar calor calumnia calva calvo calzado calzar calzon
cama camara camarada camaron cambiar cambio camello camilla caminar camino camisa camiseta camote
campana campamento campanilla campeon campesino campina campo camuflar canal canalizar canario canasta
cancelar cancha cancion candado candela candidato candil canela cangrejo canguro canibal canica canje
canoa canon cansar cantimplora cantar cantaro cantidad canto cantor cana canamo canon caos
capa capaz capilla capital capitan capitulo capote capricho capsula captar capturar capucha cara
caracol caracter caramelo caravana carbon carcajada carcel cardenal cardo carecer carencia careta carga
cargar cargo caribe caricia caridad carino carmesí carmin carnaval carne carnero carnicero caro
carpa carpeta carpintero carrera carreta carretera carril carrito carro carroza carta cartel cartera
carton casa casaca casar cascabel cascada cascara casco casero casilla casino caso caspa
casta castana castellan castigar castigo castillo casto castor casual casucha catarata catastrofe
catedra catedratico categoria catolico catorce cauce caucho caudal cauda causar causa cautela cautivo
cavar caverna cavidad cazar cazador cazuela cebada cebolla cebra ceder cedro cefiro cegar
ceja celda celebrar celebre celeste celo celos celoso celula cemento cena cenar cencerro
cenit ceniza censo censura centella centena centenar centeno centesimo centigrado centinela centro cepa
cepillo cera cerca cercar cerco cerdo cereal cerebro ceremonia cereza cerilla cero cerrar
cerro certeza certificar cerveza cesar cesped cesta cesto cetro chabola chachalaca chaleco chalet
chamarra chambon champan champion chamuscar chancla chanza chapa chaparro chapoteo chaqueta charco
charla charlar charol charro chasco chasis chato chaval checar cheque chicle chico chiflar
chileno chillar chimenea chimpance china chinche chino chispa chiste chivo chocar choclo chocolate
chofer choque chorizo chorro choza chubasco chuleta chupar churro chut cibernetica cicatriz ciclista
ciclo ciclon ciego cielo cien ciencia ciento cierre cierto ciervo cifra cigarra cigarro
ciguena cilindro cima cimiento cinco cine cinico cinta cintura cinturon cipres circo circuito
circular circulo ciruela cirujano cisne cita citar ciudad ciudadano civico civil civilizar
clamar clamor clan clandestino clara claridad clarinete claro clase clasico clasificar claudicar claustro
clavar clavel clave clavicula clavo clemente clero cliente clima climax clinica clip cloaca
cloro club coagulo cobarde cobertizo cobertura cobija cobijar cobrar cobre cobro coca coche
cochera cochino cocina cocinar cocinero coco cocodrilo codicia codigo codo codorniz cohete cohibir
coincidir cojin cojo cola colaborar colador colapso colcha colchon coleccion colecta colector colega
colegio colera colgar colibri colina colision collar colmar colmena colmillo colmo colocar colon
colonia color colorado colorear colosal coloso columna columpio coma comadre comarca combatir combate
combinar comedia comedor comentar comento comenzar comer comercial comercio comestible cometa cometer
comico comida comienzo comilla comino comisario comision comite como comodo comoda compactar compadre
compania companero comparar compas compasion compatible compendio compensar competir competencia compilar
complacer complejo complementar completo complicar complice componer comportar compra comprar comprender
comprimir comprobar comprometer compuerta compuesto compulsa computar comun comunicar comunidad concavo
concebir conceder concentrar concepto concernir concertar concha conciencia concierto concilio concluir
concluso concordar concreto concurrir concurso conde condenar condensar condicion conducir conducta
conectar conejo conexion confesar confeti confiar confianza confidencia configurar confinar confirmar
confiscar confite conflicto conformar conforme confortar confundir confusion congelar congreso congruo
conjetura conjugar conjunto conjurar conmover cono conocer conocimiento conquista conquistar consagrar
consciente conseguir consejo consentir conservar considerar consignar consistir consola consolar consolidar
consonante consorcio conspirar constancia constante constar constatar constelar consternar constipar
constituir construir consuelo consulta consultar consumir consumo contacto contagiar contagio contaminar
contar contemplar contemporizar contener contento contestar contexto contienda contiguo continencia
continente contingente continuar continuo contorno contra contrabando contradecir contraer contrafuerte
contraluz contraparte contrario contrastar contraste contratar contrato contribuir control controlar
controversia contundente convalidar convencer convenir convenio convento converger conversar convertir
convexo conviccion convidar convite convocar convoy convulsion cooperar coordinar copa copete copia
copiar copla copo coqueto coraje coral corazon corbata corcho cordel cordero cordial cordillera
cordon coreografia corneta cornisa coro corona coronar coronel corporeo corral correa correcto
corredor corregir correo correr corresponder corrida corriente corroer corromper corsario cortado
cortar corte cortejar cortejo cortesia corteza cortina corto cortometraje cosa cosecha cosechar
coser cosmetico cosmos cosquilla costa costado costal costar costilla costo costoso costura
cota cotejar cotidiano coto cotorra coyuntura co cozar crab craneo crater crear crecer
crecimiento credito credo credulo creer crema cremallera crepusculo crespo cresta cria criollo
criatura crin crisis crisol cristal criterio critica criticar croar cromo cronica cronometro
croqueta cruce crucero crucificar crudo cruel crujir cruz cruzar cuaderno cuadra cuadrado
cuadrar cuadrilla cuadro cuajar cual cualidad cualquier cuando cuanto cuarto cuarzo cuate
cuatro cubrir cucaracha cuchara cucharada cuchillo cuello cuenca cuenta cuento cuerda cuerno
cuero cuerpo cuervo cuesta cuestion cueva cuidado cuidar culebra culinar culminar culpa
culpar cultivar cultivo culto cumbre cumplir cuna cundir cuneta cuota cupo cupula
cura curar curiosear curioso curriculum cursillo cursivo curso curtir curva curvo cuspide
custodia custodiar cutis cuyo
dama danza danzar danar dano dar dardo dato deambular debajo debate debatir deber
debil debilidad debitar debito debut decada decaer decano decente decidir decimal decimo
decir decision decisivo declamar declarar declinar declive decorar decoro decretar decreto dedicar
dedo deducir defecto defender defensa deferencia deficiencia definir definitivo deforestacion deformar
defraudar degustar deidad dejar delantal delante delatar delegar deleitar deleite delfin delgado
deliberar delicado delicia delinquir delirar delirio delito delta demanda demandar demas demasia
demencia demoler demonio demora demorar demostrar demudar denegar denigrar denominar denotar denso
densidad dentadura dental dentista dentro denunciar departamento depender deponer deporte deportista
depositar deposito depravar depreciar depresion deprimir depurar derecha derecho deriva derivar
derogar derramar derredor derretir derribar derrocar derrochar derrota derrotar derrumbar desabrochar
desafiar desafio desagradar desague desahogar desaire desajustar desalentar desalojar desamparar
desangrar desanimar desaparecer desaprobar desarmar desarrollar desarrollo desastre desatar desayunar
desayuno desbancar desbordar descansar descanso descargar descargo descartar descender descenso
descifrar descolgar descollar descomponer desconcertar desconectar desconfiar desconsolar descontar
descortes describir descripcion descubrir descuidar descuido desde desden desdenar desdicha desdoblar
desear desechar desembarcar desembocar desempenar desencadenar desenfocar desenlace desenredar desenterrar
desenvolver deseo desequilibrio desertar desierto desesperar deshacer deshelar desheredar deshidratar
deshonra desidia designar desigual desilusion desinfectar desintegrar desinteres desistir deslizar
deslumbrar desmayar desmayo desmedido desmentir desmenuzar desmerecer desmesura desmontar desmoronar
desnivel desnudar desnudo desnutricion desobedecer desocupar desolar desorden desorientar despachar
despacho despacio espalda desparramar despedazar despedir despegar despejar despensa despertar
despierto despilfarrar despistar desplazar desplegar desplomar despoblar despojar desposar despreciar
desprender despreocupar despues despuntar destacar destapar destejar destellar destello desterrar
destierro destilar destinar destino destituir destornillar destreza destrozar destruir destruccion
desvan desvanecer desvelar desventaja desventura desviar desvio detallar detalle detectar detective
detector detener deterioro determinar detestar detonar detras deuda deudor devanar devastar
devolver devorar devoto dia diablo diacono diafano diagnostico diagonal diagrama dialecto dialogo
diamante diana diario dibujar dibujo diccion diccionario dicha dichoso diciembre dictado dictador
dictamen dictar diente diestro dieta diez difamar diferencia diferir dificil dificultad difundir
difunto digerir digestivo digital dignidad digno dilatar dilema diligencia diluir diluvio dimension
diminuto dimitir dinamica dinamita dinero diosa diploma diplomacia dique direccion directo director
dirigir discipulo disco discordia discreto disculpa discurso discutir disecar diseminar disenar
diseno disertar disfraz disfrazar disfrutar disgusto disimular disipar dislocar disminuir disolver
disonancia disparar disparo disparidad dispensar dispersar disponer disposicion disputa disputar distancia
distante distar distender distincion distinguir distinto distraer distribuir distrito disturbo disuadir
diurno divagar divan divergencia diverso diversion divertir dividir divino divisa divisar division
divorcio divulgar doble doblar doblegar doce docena docil doctor doctrina documento doler
dolo dolor doloso domar domesticar domicilio dominar dominio domino don donar doncella
donde dondequiera dorado dorar dormir dormitorio dorsal dorso dos dosis dotar dote
drama drastico droga dromedario ducha duchar duda dudar duelo duende dueno dulce
dulzura duo duque durar durazno dureza duro
ebanista ebano ebrio echar eclipse eco ecologia economia economico ecuacion ecuador ecuestre
edad edicion edificar edificio editar editor editorial educar efectivo efecto efectuar efervescente
eficaz eficiencia efigie efimero egoismo egoista eje ejecutar ejemplo ejercer ejercicio ejercito
el elaborar elasticidad elastico eleccion elector electrico electrodo elegante elegir elemento elenco
elefante elevar elipse elite elixir elocuencia elogiar elogio eludir emanar emancipar embajada
embajador embalar embalaje embalsamar embarazar embarcar embargo embarque embate embaucar embeber
embellecer embestir emblema embobar embolsar embozar embriagar embrollo embrujar embudo embuste
emergencia emerger emigrar eminencia eminente emision emisora emitir emocionar emocion empacar
empalagar empalmar empanada empapar empaquetar emparejar empaste empatar empate empedrar empeine
empellar empeno empenar empeorar empezar empinar empirico emplazar empleado emplear empleo
emplumar empobrecer empollar emporio emprender empresa empresario empujar empuje empunar emular
enamorar enano encabezar encadenar encajar encaje encalar encallar encaminar encantar encanto
encaprichar encarar encarcelar encargar encargo encarnar encasillar encender encerar encerrar encharcar
encia encima encina encinta enclavar encoger encolar encomendar encontrar encuentro encorvar
encrucijada encuadernar encubrir encuesta encuestar endeble enderezar endeudar endulzar endurecer
enemigo energia energetico enero enfadar enfado enfasis enfatico enfermar enfermedad enfermo
enfocar enfoque enfrascar enfrentar enfriar enfurecer enganchar engalanar enganar engano engendrar
englobar engordar engranaje engrandecer engrasar engreido engrosar engullir enigma enigmático enjaular
enjuagar enjuiciar enlace enlazar enlodar enloquecer enmarcar enmascarar enmendar enmohecer enmudecer
ennoblecer enojar enojo enorme enredar enredo enriquecer enrojecer enrollar enroscar ensalada
ensamblar ensanchar ensayar ensayo ensenar ensenanza ensillar ensimismar ensoberbecer ensombrecer
ensordecer ensuciar ensueño entablar entallar entender entendimiento enterar entero enterrar entibiar
entidad entonar entonces entornar entorpecer entrada entrana entrar entre entregar entremeter
entrenar entresacar entretener entrevista entristecer entrometer entronizar entusiasmar entusiasmo
enumerar enunciar envanecer envasar envase envejecer envenenar enviar envidia envidiar envio
envolver envuelto epica epico epidemia epilogo episodio epitafio epoca epopeya equilibrar equilibrio
equipaje equipar equipo equivaler equivocar era erigir erizar ermita erogar erosion erradicar
errar errata error erudito erupcion esbelto esbozar esbozo escabroso escala escalar escalera
escalofrio escalon escama escamotear escandalo escanear escaner escapar escaparate escape escarabajo
escaramuza escarbar escarcha escardar escasear escasez escaso escena escenario escenografia esceptico
esclarecer esclavo escoba escocer escoger escolar escolta esconder escoria escorpion escote
escribano escribir escrito escritor escritorio escritura escrupulo escrutar escuchar escudo escuela
esculpir escultor escultura escupir escurrir ese esencia esencial esfera esferico esfinge esforzar
esfuerzo esgrima eslabon esmaltar esmalte esmeralda esmero esofago espacio espacioso espada espalda
espantar espanto espanol esparcir espasmo espatula especia especial especie especifico espectaculo
espectador espectro especular espejo espera esperar espesar espeso espesor espia espiar espiga
espina espinaca espinal espinazo espino espinilla espionaje espiral espirar espiritu espiritual esplendido
esplendor espoleta esponja espontaneo espora esporadico esposa esposo espuela espuma espumar
esqueleto esquema esquiar esquila esquina esquivar estabilidad establecer estable establo estaca
estacion estacionar estadio estadistica estado estafa estafar estallar estallido estambre estampa
estampar estancar estancia estandar estanque estante estanteria estar estatua estatura estatuto
este estela estelar estepa esteril estero estetica estilo estima estimar estimular estimulo
estio estipular estirar estirpe estofado estomago estorbar estorbo estornudar estornudo estrabismo
estrago estrangular estrategia estratega estrato estrella estremecer estrenar estreno estrechar estrecho
estrella estrepito estresar estres estribo estricto estridente estrofa estropear estructura estruendo
estrujar estuche estudiar estudio estudioso estufa estupendo estupido estupor etapa eternidad
eterno etica etico etiqueta etnia euforia eufemismo euforico evacuar evadir evaluar evangelio
evaporar evasion evento eventual evidencia evidente evitar evocar evolucion evolucionar exacto
exagerar exaltar examen examinar exasperar excavar exceder excelente excelencia exceptuar excepto
excesivo exceso excitar exclamar excluir exclusivo excremento excursion excusa excusar execrar
exentar exento exhibir exigir exilio eximir existir exito exitoso exodo exonerar exorbitante
exorcismo exotico expandir expansion expatriar expectacion expectativa expedicion expedir expeler
expender experiencia experimento experto expirar explicar explicito explorar explosion explotar
exponer exportar exposicion expresar expresion expresivo expreso exprimir expropiar expulsar exquisito
extasis extemporaneo extender extension extenso extenuar exterior exterminar externo extinguir
extirpar extorsion extraer extrano extranjero extraordinario extravagar extraviar extremo exuberante
exultar
fabrica fabricar fabula fabuloso faccion faceta facil facilitar facilidad facsimil factible
factor factura facturar facultad facultar faena faisan faja fajar falacia falda falange
falla fallar fallecer fallo falso falsificar falta faltar fama famoso fanal fanatico
fandango fanfarron fango fantasia fantasma fantastico fardo farfullar fariseo farmacia faro
farol farra farsa fascinante fascinar fase fastidiar fastidio fatal fatiga fatigar fauna
favor favorable favorecer favorito faz fe fealdad febrero fecha fechar fecundo federacion
federal fechoría felicidad feliz felino felpa femenino fenecer fenix fenomeno feo feria
fermento feroz ferreo ferreteria ferrocarril ferry fertil fervor festejar festejo festin festival
festivo feto feudal feudo fiable fiador fianza fiar fibra ficcion ficha fichar ficticio
fidelidad fideo fiebre fiel fiera fiereza fiesta figura figurar fijar fijo fila
filamento filantropo filarmonica filete filial filigrana filmar filme filo filologia filosofia
filtrar filtro fin final finalidad finalizar finanza finca fingir finito fino finura
firma firmar firme firmeza fiscal fisico fisonomia fisura flaco flagelo flama flamenco
flanco flanquear flaquear flauta flecha fleco flema flete flexible flexionar flojo flor
flora florecer florero floresta florido florin flotar flote flotilla fluctuacion fluido fluir
flujo fluor fobia foca foco fofo fogata fogon fogoso folclore foliacion folio
follaje folleto fomentar fomento fonda fondo fonetica fonografo fontanero forastero forcejear forja
forjar forma formacion formal formalizar formar formato formidable formula formular forno foro
forraje forrar forro fortalecer fortaleza fortificar fortin fortuita fortuna forzador forzar
forzoso fosa fosfato fosforo fosil foso foto fotografia fotografo fraccion fractura fragancia
fragata fragil fragmento fragua frambuesa franco franela franja franqueo franquear franquicia frasco
frase fraternidad fraude fray frazada frecuencia frecuente fregar freir freno frente fresa
fresco frescura fresno frialdad friccion friega frijol frio frisa frito frivolidad frivolo
fronda frondoso frontal frontera fronton frotar fructifero frugal fruncir frustrar fruta frutero
fruto fuego fuelle fuente fuera fuerte fuerza fuga fugaz fugitivo fulano fulgor
fulminar fumar fumigar funcion funcionar funcionario funda fundacion fundar fundir fundo funebre
funeral funesto fungir furia furioso furor furtivo fusible fusil fusion fusionar fustigar
futbol futil futuro
gabinete gacela gaceta gafa gajo gala galan galante galardon galaxia galeno galeria
galgo galleta gallina gallo galon galopar galope gama gamba gambito gamuza gana
ganaderia ganado ganancioso ganancia ganar gancho gandul ganga ganglio gangrena ganso ganzua
garabato garaje garantia garantizar garbanzo garbo garfio garganta gari garita garra garrafa
garrapata garrote garza gas gasa gaseosa gasoil gasolina gastar gasto gata gatear
gatillo gato gaveta gavilan gaviota gazapo gema gemelo gemido gemir gen genealogia
generacion general generalizar generar genero generoso genesis genetica genial genio gente
gentil gentio genuino geografia geologia geometria geranio gerente germen germinar gesta
gestacion gestionar gestion gesto gestual gesticular gigante gigantesco gimnasio gimnasia gimoteo
ginebra girar girasol giro gitano glaciar glacial gladiador glande glandula glamour globo
gloria glorioso glosa glosario gloton glucosa gluten gobernar gobierno goce gofrar gol
golear golfo golondrina golosina goloso golpe golpear goma gondola gordo gordura gorila
gorra gorrión gorro gota gotear gotera gozar gozo grabacion grabar gracejo gracia
gracioso grada gradacion grado graduacion graduar grafico grafito grajo grama gramatica gramo
granada granado grande grandeza grandioso granero granito granja granjero grano grasa graso
gratificar gratis gratitud grato gratuito grava gravamen gravar grave gravedad gravitar graznar
greca gremio grena griego grieta grifo grillo grima gringo gripe gris gritar grito
groseria grosero grosor grua grueso grumo grunir gruno grupo gruta guacamayo guacamole
guante guapo guarda guardar guarderia guardia guardian guarida guarismo guarnicion guayaba gubernamental
guerra guerrero guerrilla guia guiar guijarro guillotina guinda guino guionar guion guirnalda
guisar guiso guitarra gula gusano gustar gusto gustoso gutural
haba haber habil habilitar habito habitar habitacion habitual hablar hacedor hacer hacha
hacia hacienda hada hado halagar halago halcon hallar hallazgo halo hamaca hambre
hambriento hamburguesa harina haragan harpa hartar harto hasta hastio haz hazana hebilla
hebra hebreo hechizar hechizo hecho hectarea heder hedor helada helado helar helecho
helice helicoptero helio hematie hembra hemisferio hemorragia henchir hender hendidura heno heraldo
herbario herbivoro heredar heredero herencia herida herir hermana hermano hermetico hermoso hermosura
hernia heroe heroico herradura herramienta herrero herrumbre hervir hervor heterogeneo hexagono
hez hidalgo hidratar hidraulico hidrogeno hiedra hiel hielo hiena hierba hierro higado
higiene higo higuera hija hijo hilar hilera hilo hilvanar himno hincar hinchar
hinojo hipar hiperbole hipico hipnosis hipo hipocrita hipodromo hipopótamo hipoteca hipotesis hiro
hirsuto hispano historia historiador historico hito hocico hogar hoguera hoja hojalata hojaldre
hojear hola holgado holganza holgazan holocausto hombre hombro homenaje homicidio homonimo honda
hondo hondura honestidad honesto hongo honor honorable honra honrado honrar hora horario
horca horchata horda horizonte horizontal horma hormiga hormigon horno horoscopo horrendo horrible
horripilante horror horroroso hortaliza hortera horticultor hospedar hospital hospitalario hostia hostigar
hostil hotel hoy hoyo hoz hueco huelga huella huerta huerto hueso huesped hueste
hueva huevo huida huir hule hullero humano humanidad humareda humear humedad humedo
humildad humilde humillar humo humor hundir huracan hurano hurgar huron hurtar hurto
husmear huso
ibero icono ida idea ideal idealizar identico identificar identidad idilio idioma idiota
idolo idoneo iglesia iglu ignaro igneo ignicion ignorancia ignorar igual igualar igualdad
ijada ilacion ilegal ileso ilicito ilimitado ilogico iluminar ilusion ilusionar ilustrar ilustre
imagen imaginar iman imbecil imberbe imbuir imitar impaciencia impaciente impacto impagable impar
imparcial impartir impasible impavido impecable impedir impedimento impeler impenetrable impensable imperar
imperativo imperceptible imperdible imperfecto imperial imperio imperioso impermeable impersonal impertinente
impetu impetuoso impio implacable implantar implicar implicito implorar imponente imponer importacion
importancia importante importar importe importunar imposible imposicion impotente impregnar imprenta
imprescindible impresionar impresion impreso impresor imprimir impropio imprudente impuesto impugnar
impulsar impulso impune impuro imputar inabarcable inacabable inaccesible inaceptable inactivo inadecuado
inadmisible inagotable inaguantable inalterable inamovible inanimado inapelable inapreciable inaudito inaugurar
incalculable incandescente incansable incapaz incauto incendiar incendio incentivar incentivo incesante
incidencia incidente incidir incierto incinerar incipiente inciso incitar inclinar incluir inclusivo
incluso incoherente incoloro incomodo incomparable incompleto incomprensible inconcebible incondicional
inconexo inconmensurable inconsciente inconstante incontable incontinente inconveniente incorporar incorrecto
incorregible incredulo increible incrementar incremento incriminar incrustar incubar inculcar inculpar
inculto incumbir incumplir incurrir incursion indagar indebido indeciso indeleble indemne indemnizar
independencia independiente indescifrable indeseable indicar indice indicio indiferencia indiferente indigena
indigente indigestion indignar indigno indirecto indisciplina indiscreto indispensable indisponer indistinto
individual individuo indocil indole indolente indomable indomito inducir indudable indulgencia indultar
indulto industria industrial inebriar inedito inefable ineficaz ineludible ineptitud inepto inercia
inerme inerte inesperado inestable inestimable inevitable inexacto inexorable inexperto inexplicable
inexpresivo inexpugnable in extremis infalible infamar infamia infancia infantil infanteria infarto
infatigable infausto infeccion infectar infeliz inferior inferir infernal infestar infidelidad infiel
infierno infimo infinidad infinito inflacion inflamar inflar inflexible infligir influir influencia
influjo informacion informar informe infortunio infraccion infractor infrarrojo infraestructura infringir
infructuoso infundado infundir infusión ingeniar ingenieria ingeniero ingenio ingenuo ingerir ingrato
ingrediente ingresar ingreso inhabitable inhalar inherente inhibir inhospito iniciar inicio inicuo
inimaginable inimitable injusticia injusto inmaculado inmaduro inmanente inmarcesible inmaterial inmediato
inmemorial inmensidad inmenso inmerso inmigrante inminente inmiscuir inmovil inmundicia inmundo inmune
inmunidad inmutable innato innecesario innegable innoble innovar innumerable inocencia inocente inodoro
inofensivo inolvidable inoperante inoportuno inorganico inquietar inquieto inquietud inquilino inquina
inquirir inquisicion insaciable insalubre insano inscribir insecto inseguro insensato insensible inseparable
inseparado insertar inservible insignia insignificante insinuar insipido insistir insolencia insolente
insolito insoluble insomnio insondable insoportable inspeccion inspirar instalar instancia instante
instaurar instigar instinto institucion instituir instruir instrumento insubordinado insuficiente insular
insultar insulto insuperable intacto intangible integral integrar integridad intelecto intelectual
inteligencia inteligente inteligible intencion intenso intensidad intentar intento interactuar intercambiar
intercambio interceder interceptar interes interesar interferir interino interior interjeccion intermedio
interminable intermitente internar interno interpelar interpretar interrogar interrumpir intervalo intervenir
intestino intimo intimidar intitular intolerable intolerancia intonso intoxicar intranquilo intransigente
intratable intrepido intriga intrigar intrincado intrinseco introducir introduccion introito intromision
intruso intuicion intuir inundar inutil invadir invalidar invalido invariable invasion inventar
invento inventario invernadero inverosimil inverso invertir investigar invierno inviolable invisible invitar
invocar involucrar inyeccion inyectar ir ira iracundo iran iridio iris ironia ironico
irracional irradiar irreal irregular irremediable irremisible irreparable irreprochable irresistible irresoluto
irrespetuoso irresponsable irreversible irrevocable irrigar irrisorio irritar irrupcion isla islam
islandes islote israelita istmo italiano italo item itinerario izar izquierda izquierdo
jabali jabon jabonera jaca jacinto jactancia jactar jade jadear jalea jalon jamar
jamon jamas jaque jarabe jarana jardin jardinero jarra jarro jarron jaspe jaula
jauria jazmin jefe jengibre jerarquia jerga jeringa jeroglifico jersey jesuita jinete jira
jirafa jiron jocoso joroba jorobado jornada jornal jornalero joven jovial joya joyero
jubilar jubileo jubilo judio juego jueves juez jugador jugar juglar jugo jugoso
juguete juicio juicioso julio junio junta juntar junto juramento jurar jurado juridico
justicia justiciero justificar justo juvenil juventud juzgado juzgar
kilo kilogramo kilometro kilovatio kimono kiosco kiwi
laberinto labia labial labio labor laborar laboratorio laborioso labranza labrar labriego laca
lacayo lacerar lacio laconico lacra ladera ladino lado ladrar ladrido ladrillo ladron
lagartija lagarto lago lagrima laguna laico lama lamentar lamento lamer lamina laminar
lampara lana lanza lanzar lanzadera lapicero lapida lapiz lapso larga largar largo
largura laringe larva lasitud lastima lastimar lastre lata latente lateral latido latigo
latin latir latitud laton laud laureado laurel lavar lavabo lavanda lavanderia laxo
lazada lazo leal lealtad leccion leche lecho lechuga lector lectura leer legacion legado
legal legalizar legar legendario legible legion legislar legitimo lego legua legumbre leido
lejanía lejano lejos lema lencería lengua lenguaje lente lenteja lento lena lenador
leon leopardo lepra lerdo lesion lesionar letal letania letargo letra letrado letrero
leucemia leva levantar leve levita levitar lexema lexico ley leyenda liante liar
libacion libélula liberal liberar libertad libertinaje libra librar libre libreria libreta libro
licencia licenciar licito licor licuadora lider lidiar liebre lienzo liga ligar ligero
lija lijar lila lima limar limitar limite limosna limosnero limpiar limpio linaje lince
lindar linde lindero lindo linea lineal lino linterna lio liquidar liquido lira lirio
liso lisonja lista listar listo litera literal literatura litigio litio litoral liturgia
liviano llama llamada llamar llamarada llano llanta llanto llave llavero llegada llegar
llenar lleno llevar llorar lloro llover llovizna lluvia lluvioso loable lobo lobulo
local localizar localizacion loco locura locucion locutor lodazal lodo logica logico lograr
logro loma lombo lona longevidad longevo longitud lonja loro losa lote loteria
loza lozania lozano lubrico lucero lucha luchar lucido lucir lucro ludo luego
lugar lugubre lujo lujuria lumbre luminaria luminoso luna lunar lunes lupa lupulo
lustre lustro luto luz
maceta madera madre madruga maduro maestro magia magico magnifico maiz majestad mal maleta
malo mama manana mancha mandar mando manejo manga mango mano mansa manta manteca mantel
mantener manto manzana mapa maquina mar maravilla marca marcar marcha marchar marco marea
marfil margen marido marina marino mariposa marisco marmol marron martillo marzo mas masa
mascara mascota masticar matar materia material matiz matricular matriz maximo mayo mayor mayoria
mazo mecanica mecanico mecha medalla media mediana medianoche mediar medicina medico medida medir
meditar medula megafono mejilla mejor mejorar melodia melon membrana memoria mencionar menor menos
mensaje mensajero mente mentir mentira menudo mercader mercado mercancia merecer merienda merito mero
mes mesa meseta mesilla meson mestizo meta metal metamorfosis meteorito meter metodo metro
mezcla mezclar miedo miel miembro mientras miercoles miga migaja mil milagro milenio militar
milla millon mimar mimo mina mineral minero minima minimo ministerio ministro minoria minuto
mio mirada mirar mirlo misa miserable miseria misil mismo misterio misterioso mistico mitad
mito mochila moda modelo moderar moderno modesto modo mofa mojar molde moldear moler
molestar molestia molino momento momia moneda monitor mono monopolio monotono monstruo monta montar
montana monte monticulo monto monton monumento moral morada morado morador moralidad morder mordisco
moreno morir moro morro mortal mortero mosca mosquito mostrar mota motel motivo moto
motor mover movil movimiento mozo mucama muchacha muchacho mucho mudar mudo mueble muela
muelle muerte muerto muestra muestreo mugir mujer mula muleta multa multiple multiplicar multitud
mundial mundo muneca muneco muralla murcielago muro musculo museo musgo musica musical musico
muslo mustio mutuo muy
nacer naciente nacimiento nacion nacional nada nadar nadie nafta naipe naranja nariz narrar
nata natacion nativo natural naturaleza naufrago naufragio navaja naval nave navegar navidad navio
neblina necesario necesidad necio nectar negar negativo negligencia negocio negro nene nervio nervioso
neto neumonia neutro nevada nevar nevera nexo ni nicho nido niebla nieta nieto nieve
ninfa ningun ninguno nina ninez nino nivel no noble nobleza nocion nocivo noche
nodriza nogal nomada nombrar nombre nomina nominar nono nordeste noreste norma normal norte
nos nosotros nota notable notar noticia notificar notorio novato novedad novela noveno noventa
novia noviembre novio nube nublado nuca nucleo nudillo nudo nuera nuestro nueva nueve
nuevo nuez nulo numero numeroso nunca nutria nutrir
obedecer obeso obispo objeto obligar obra obrar obrero obsceno obsequiar observar obsesion obstaculo
obtener obvio ocasion occidente oceano ocho ochenta octubre ocultar oculto ocupar ocurrir odiar
odio odisea oeste ofender ofensa oferta oficial oficina oficio ofrecer ogro oido oir
ojal ojala ojo ola oleada oleaje oler olfato oliva olivo olla olmo olor
olvidar olvido ombligo omitir omnibus onda ondear onza opaco opcion opera operar opinar
opinion opio oponer oportuno opositor oprimir optar optica optimo opuesto oracion orador oral
orar orbita orden ordenar ordinario oreja orfanato organico organismo organo orgullo orgulloso orientar
oriente origen original originar orilla orina oro orquesta ortiga oruga osadia osar oso
ostentar ostra otono otorgar otro ovalo oveja ovillo ovni oxido oxigeno oyente
pabellon pabilo pabulo pacer paciencia paciente pacifico pactar pacto padecer padre padrino padron
paella pagar pagina pago pais paisaje paja pajaro pala palabra palacio paladar palanca
palco palido palillo palma palmada palo paloma palpar palpitar pan panaderia panadero panal
panda pandero pandilla panel panico pano pantera pantalon pantano panuelo papa papel papeleta
papilla paquete par para paracaidas parada parado paradoja paraguas paraiso paralisis paralizar parar
parcela parcial pardal pardo parecer pared pareja pariente parir paro parpado parque parra
parrafo parrilla parte partera participar particula partida partido partir pasa pasado pasaje pasajero
pasar pasatiempo pascua pasear paseo pasillo pasion pasivo paso pasta pastel pastelero pastilla
pasto pastor pata patada patata patear patente paterno patin patinar patio pato patria
patrimonio patron patrulla pausa pauta pavo payaso paz peaje peatonal peca pecado pecar
pecho peculio pedal pedazo pedir pedregal pegar peinar peine pelar peldaño pelea pelear
pelicano pelicula peligro peligroso pelo pelota peluca peluche pena penacho penal pendulo penetrar
peninsula penitencia penoso pensar pensamiento pension penultimo pena penon peor pepino pequeno
pera percance percibir perder perdicion perdida perdon perdonar perdiz perecer peregrinacion pereza perezoso
perfeccion perfecto perfil perfumar perfume pergamino pericia pericote periferia perilla periodo periodico periodista
perla permanecer permanente permiso permitir pero perplejo perro perseguir perseverar persiana persistir persona
personaje personal persuadir pertenecer pertinaz perverso pervertir pesa pesado pesar pesca pescado pescador
pescar pescuezo pesebre peseta pesimo peso pestana peste petalo peticion petreo petroleo pez
piano piar pica picadura picante picar picaro pico pie piedad piedra piel pierna
pieza pijama pila pilar pillaje pillar pilon piloto pimenton pimienta pimiento pinar pincel
pinchar pincho pino pinta pintar pintor pintura pinza pina pinon piojo pipa pique
piramide pirata piropo pisada pisar piscina piso pista pistola pita pitar pito pizarra
placa placentero placer placido plaga plan plana plancha planchar planeta plano planta plantar
plantilla plasmar plastico plata plataforma platano platea plateado platillo plato playa plaza plazo
plazoleta plebe plegar pleno pleito pliego plomo pluma plural plus poblacion poblar pobre
pobreza pocion poco podar poder poderoso podio podredumbre poema poesia poeta polen polea
policia polilla poliza pollo polo polvo polvora pomada pomo pompa pomposo ponderar poner
poniente pontifice ponzona popa popular popularidad poquito por porcelana porcentaje porcion pordiosero porfia
porque porra porta portada portador portal portar porte portero portico porton posada posar
poseer posesion posible posicion positivo posponer posta poste posterior postigo postizo postor postrar
postre postura potable potaje potencia potente potro pozo practica practicar practico pradera prado
precario precaucion preceder precepto preciado precio precioso precipicio preciso precocidad precursor predecesor predicar
predecir predio predominar preferir pregunta preguntar prejuicio preliminar preludio premio prenda prender prensa
preocupar preparar presa presagio prescindir prescribir presencia presentar presente preservar presidir presion presionar
preso prestar prestamo prestigio presumir presunto presupone pretender pretexto prevalecer prevenir prever previo
prima primavera primer primero primo primor princesa principal principe principio prisa prision prisionero
privado privar privilegio proa probable probar problema proceder proceso proclama proclamar procurar prodigio
producir producto proeza profano profecia proferir profesion profesor profeta profundo programa progresar progreso
prohibir projimo prole prolijo prologo prolongar prometer promesa promedio promover promulgar pronombre pronto
pronosticar pronostico pronunciar propagar propenso propiedad propina propio proponer proporcion proposito propuesta prorroga
prosa proseguir prosperar prospero protagonista proteger proteina protesta protestar protocolo prototipo provecho proveer
provenir proverbio provincia provision provocar proximo proyecto proyectar prudencia prudente prueba pubertad publicar
publicidad publico puchero pudor pueblo puente puerco puerta puerto pues puesto pujanza pulcro
pulga pulgar pulido pulir pulmon pulpo pulsar pulso pulverizar puma puna punal punalada
punta puntada puntal punteria puntilla punto puntual pupila pupitre pureza purga purgar purificar
puro purpura pus putrefacto
que quebrada quebrar quedar queja quejarse quemadura quemar querer querida querido queso quiebra
quien quieto quietud quijada quilate quimera quimica quimico quince quinientos quinta quintal quinto
quiosco quitar quiza quizas
rabano rabia rabino rabo racha racial racimo racion racional radar radiacion radiador radiante
radiar radical radio radioactivo rafaga raiz raja rajar rala ralo rallar rama ramaje
rambla ramillete ramo rampa rana rancho rango ranura rapido rapina raposo raptar rapto
raqueta raro ras rascar rasgar rasgo rasguno raso raspar rastrear rastro rata ratero
ratificar rato raton raudal raya rayar rayo raza razon razonar reaccion reaccionar real
realidad realizar realzar reanimar reanudar rebaja rebajar rebanada rebano rebasar rebatir rebelar rebelde
rebelion rebosar rebotar rebote rebuscar recaer recaida recalcar recamara recambiar recambio recargar recargo
recatar recato recaudar recavar recelo recelar reciente recien recinto recio recipientes reciproco recitar
reclamar reclamo reclinar recluir recluta reclutar recobrar recoger recoleccion recomendar recompensa recompensar reconciliar
reconocer reconquista reconstruir recordar recorrer recorrido recortar recorte recostar recrear recreo recta rectangulo
rectificar recto rectitud rector recua recuadro recuento recuerdo recuperar recurrir recurso red redactar
rededor redencion redentor redil redimir redoblar redoma redondo reducir reduccion redundar reedificar reelegir
reembolsar reemplazar reemplazo reencarnar reenviar referir refinar reflejar reflejo reflexion reflexionar refluir reflujo
reforma reformar reforzar refuerzo refugiar refugio refulgir refundir refunfunar refutar regadera regadio regalar
regalia regalo reganar regar regata regatear regazo regencia regenerar regentar regente regidor regimen
regio region regional regir registrar registro regla reglamento regocijar regocijo regodear regresar regreso
regular rehacer rehen rehuir rehusar reina reinado reinar reino reir reiterar reja
rejilla relajar relamer relampago relatar relato relativo relente relevar relevo relicario relieve religion
religioso relinchar reliquia rellenar relleno reloj relucir relumbrar remachar remanso rematar remate remedar
remediar remedio remendar remesa remitir remo remojar remolacha remolcar remolque remolino remontar remorder
remoto remover remunerar renacer rencilla rencor rendicion rendija rendimiento rendir renegar renglon reno
renombre renovar renta rentable rentar renuncia renunciar reo reparar reparto repasar repaso repecho
repeler repente repentino repercutir repetir repicar repisa repleto replica replicar reponer reportaje reportar
reposar reposo reprender represalia representar represion reprimir reprobar reprochar reproche reproducir reptil republica
repudiar repuesto repugnar repulsa reputacion requerir requiebro requisito res resabio resaca resarcir resbalar
rescatar rescate rescindir resecar resentir reserva reservar resfriado resfriar resguardar resguardo residencia residente
residir residuo resignar resinar resistir resistencia resolucion resolver respaldo respetar respeto respirar resplandecer
resplandor responder respuesta resquicio resta restablecer restar restaurar resto restriccion restringir resucitar resuelto
resultado resultar resumen resumir resurgir retablo retador retama retar retardo retazo retener retina
retirar retiro reto retocar retoque retorcer retorica retornar retorno retorta retozar retractar retraer
retranca retrasar retraso retratar retrato retrete retribuir retroceder retroceso retumbar reuma reunion reunir
revalidar revelar revancha reventar reverencia reverendo reverso reves revestir revivir revocar revolcar
revolucion revolver revuelo revuelta rey reyerta rezar rezo riachuelo ribera rico ricura
ridiculo riego rienda riesgo rifa rifar rifle rigido rigor rima rimar rincon rina
rinon rio riqueza risa risco risible risueno rito ritmo ritual rival rivalidad rizar
rizo roble robo robot robusto roca roce rociar rocio rodar rodear rodeo rodilla
rodillo roer rogar rojizo rojo rol rollizo rollo romance romano rombo romeria romo
rompecabezas romper ron roncar ronco ronda rondar ronquido ronzal ropa ropaje ropero ro roque
rosa rosal rosario rosca roseta rosado rostro rota rotacion rotar roto rotulo rotundo
rotura rozar rubi rubio rubor rudo rueca ruedo ruego rugido rugir rugoso ruido
ruidoso ruin ruina ruinoso ruisenor ruleta rumbo rumiar rumor runa ruptura rural ruta
rutina
sabado sabana saber sabiduria sabio sable sabor saborear sabroso sacar sacerdote saciar saciedad
saco sacramento sacrificio sacrificar sacrilegio sacro sacudida sacudir saeta sagaz sagrado sahumar sal
sala salado salar salario salchicha saldar saldo salida salir saliva salmo salmon salon
salpicar salsa saltar salto salud saludable saludar saludo salvacion salvado salvador salvaje salvar
salvo samovar sanar sancionar sandalia sandia saneamiento sanear sangre sangriento sanidad sano santa
santidad santo santuario sana sapo saque saqueo sarampion sarcasmo sardina sargento sarmiento sarna
sarten sastre satelite satira satisfaccion satisfacer saturar sauce sauco sauna savia saxofon saya
sazon sazonar secar seccion seco secreta secretario secreto secta sector secuela secuencia secuestrar
secuestro secular secundaria secundario sed seda sedan sedante sedar sede sedentario sediento seducir
segar seguida seguido seguir segun segundo seguro seis seleccion seleccionar selva semana semanal
semblante sembrado sembrar semejante semejanza semen semental semestre semilla seminario sémola senado senador
sencillez sencillo senda sendero seno sensacion sensato sensibilidad sensible sensor sensual sentar sentencia
sentenciar sentido sentimiento sentir sena senal senalar senor senora senoria senorita separar sepelio
septiembre septimo sepulcro sepultar sepultura sequia sequito ser serenar serenata sereno serie seriedad
serio sermon seron serpentear serpiente serranía serrar serrin servicial servicio servidor servidumbre servil
servilleta servir sesenta sesgo sesion seso seta setecientos setenta setiembre seto severidad severo
sexo sexto sexual si sibila sicario sidra siega siempre sien sierpe sierra siervo
siesta siete sifon siglo significado significar signo siguiente silaba silbar silbido silencio silencioso
silla sillin sillon silo silueta silvestre sima simbolo simbolico simetria simiente simil similar
similitud simio simpatia simpatico simple simplicidad simplificar simular simultaneo sin sincero sindical sindicato
sinfonia singular siniestro sino sinodo sinonimo sinopsis sintaxis sintesis sintoma sinuoso sintonía
sirena sirga sirviente sismo sistema sistematico sitio situacion situar sobaco sobar soberania soberano
soberbia soberbio soborno sobornar sobra sobrar sobre sobrecarga sobrecoger sobrehumano sobremesa sobrenatural sobresalir
sobresalto sobreseer sobrevenir sobrevivir sobriedad sobrina sobrino sobrio socavar sociable social sociedad socio
sociologia socorrer socorro soda sodio sofa sofisma sofisticado sofocar soga sol solamente solar
soldado soldar soledad solemne solemnidad soler solfa solicitar solicitud solidez solido solitario
solo solomillo soltar soltera soltero soltura solucion solucionar solvente sombra sombrero sombrio someter
somier somnolencia son sonaja sonar sonda sondeo soneto sonido sonoro sonreir sonrisa sonrojar
sonrojo sonsacar sonar sonador sonecillo sopa sopapo sopesar soplar soplo sopor soportar soporte
sor sorber sorbo sordera sordo sordomudo sorpresa sorprendente sorprender sortear sorteo sortija sosa
sosegar sosiego soslayo soso sospecha sospechar sosten sostener sota sotana sotano soto suave
suavidad suavizar subalterno subasta subastar subconsciente subdito subir subitamente subito sublevar sublime subrayar
subscribir subsecuente subsidio subsistir substancia substituir sustraer subterraneo subtítulo suburbio subvencion suciedad sucio
suculento sucumbir sud sudar sudario sudeste sudoeste sudor suegra suegro suela sueldo suelo
suelto sueno suero suerte sueter suficiente sufijo sufrir sugerir suicidio sujecion sujetar sujeto
sulfato sultana sultan suma sumar sumario sumergir sumidero sumision sumiso sumo suntuoso supeditar
superacion superar superavit superficial superficie superfino superfluo superior superioridad supermercado superponer supersticion supervisor
suplantar suplemento suplica suplicar suplir suponer suposicion supremo suprimir supuesto sur surcar surco
sureno surgir surtidor surtir susceptible suscitar suspender suspension suspicacia suspirar suspiro sustancia sustancioso
sustantivo sustentar sustento sustituir sustituto susto sustraer susurrar susurro sutil sutileza sutura suyo
tabaco tabano taberna tabique tabla tablado tablero tableta tablon tabu taburete tacaño tacha
tachar tachuela tacito taco tacon tactica tactico tacto tafetán tajar tajo tal tala
taladrar taladro talamo talante talar talco talento talisman talla tallar tallarin talle taller
tallo talon tamal tamano tamarindo tambalear tambien tambo tambor tamiz tampoco tan tanda
tangible tango tanque tantear tanteo tanto tapa tapar tapete tapia tapiz tapon taquilla
taquigrafia tardanza tardar tarde tardio tarea tarifa tarima tarjeta tarro tarta tartamudo tartana
tasar tatarabuelo tatuaje tatuar tauro taza tazon te tea teatro techar techo tecla
teclado tecnica tecnico tecnologia tedio tedioso teja tejado tejer tejido tejon tela telar
telarana tele telefono telegrafo telegrama telescopio television tema temblar temblor temer temerario temeridad
temeroso temor tempano temperamento temperar tempestad templado templanza templar temple templo temporada temporal
temprano tenacidad tenaz tenaza tender tendero tendido tendon tenebroso tenedor tener tenia tenis
tenor tension tenso tentacion tentar tente teniente tenir tenue teologia teorema teoria terapeutica
tercero tercio terco tergiversar terma termal termico terminar termino termometro terna ternero terno
ternura terrado terraplen terraqueo terraza terremoto terreno terrenal terrestre terrible territorio terron terror
terso tertulia tesis tesoro test testar testimonio teta tetera tetrico texto textura tez
ti tia tibieza tibio tiburon tiempo tienda tienta tientas tierno tierra tieso tiesto tifo
tigre tijera tilde tilo timar timbal timbre timidez timido timo timon timpano tina
tinaja tinglado tiniebla tino tinta tinte tintero tintineo tinto tintura tina tio tipico
tipo tira tirada tirador tirania tirano tirante tirar tiritar tiro tiron tirria tisis
titan titere titular titulo tiza tizon toalla tobillo tobogan toca tocador tocar tocayo
tocino todavia todo toga toldo tolerancia tolerar tollo toma tomar tomate tomillo tomo
tonada tonalidad tonel tonelada tono tontear tonteria tonto topacio topar tope topico topo
toque torax torbellino torcer torcido torearlo torear torero tormenta tormento tornillo torno toro
torpe torpeza torpedo torre torrente torrido torso torta tortilla tortuga tortura torturar tosco
toser tosigo tostar tostada total totem toucan toxico tozada traba trabajar trabajo trabar
trabazon trabuco traccion tracoma tradicion tradicional traducir traduccion traer trafico tragadero tragar tragedia
tragico trago traicion traicionar traidor trailla traje trajin trama tramar tramite tramo trampa
trampolin tranca trance tranquilo tranquilizar transaccion transcurrir transcurso transeunte transferir transfigurar transformar transfuga
transgredir transicion transigir transitar transito transitorio transmitir transmutar transparente transpirar transportar transporte transponer
tranvia trapecio trapero trapo traquea tras trascender trascurrir trasero trasfondo trasladar traslado traslucir
trasmallo trasnochado traspasar traspaso traspie trasplantar trasplante trasponer trastear trastero trasto trastorno tratar
trato trauma traves travesia travieso trayecto trayectoria traza trazar trebol trece trecho tregua
treinta tremendo tremolina tremor tren trenca trenza trepar tres treta triangulo tribu tribunal
tributo triciclo trigo trillizo trillo trimestral trimestre trinar trinchera trineo trinidad trio tripa
triple triplicar tripode triptico tripulacion tripular triste tristeza triturar triunfo triunfar trivial triza
trocar trocha trofeo troglodita tromba trombon trompa trompeta trompo tronador tronar tronco trono
tropa tropel tropezar tropico trotar trote trova trovadore trozar trozo trucha truco trueno
trueque trufa truhan truncar truque tu tuberia tubo tucan tuerca tuerto tuetano tufo
tulipan tullido tumba tumbar tumbo tumor tumulto tuna tunel tunica tupido turba
turbar turbina turbio turbulento turco turismo turista turquesa turron tutela tutor tuyo
ubicacion ubicar ubre ufano ulcera ulterior ultimo ultrajar ultraje umbral umbria unanimidad unanime
uncion undécimo ungir unicamente unico unidad unificar uniforme uniformidad union unir unisono unitario
universal universidad universo uno untar una uranio urbano urbe urdir urgencia urgente urna
urogallo urraca urticaria usado usar uso usted usual usuario usufructo usura usurpar utensilio
util utilidad utilizar utopia uva
vaca vacacion vacante vaciar vacilar vacio vacuna vacunar vado vagabundo vagar vago vagon
vaguada vahido vaho vaina vainilla vaiven vajilla vale valedor valentia valer valeroso valido
valiente valija valioso valla valle valor valorar valuar valvula vampiro vanagloria vandalismo vanidad
vano vapor vaquero vara varar variable variacion variar variedad varilla vario varon vasallo
vasco vaselina vasija vaso vastago vasto vate vaticinar vaticinio vatio vaya vecindad vecino
vector vedar vega vegetacion vegetal vegetar vehemencia vehiculo veinte vejez vela velada velador
velar velero veleta vello velo velocidad veloz vena venablo venado vencedor vencer venda
vendaval vender vendimia veneno venenoso venerar venganza vengar venia venida venir venta ventaja
ventanilla ventana ventilar ventisca ventosa ventura ver vera veracidad verano veras veraz verbal
verbena verbo verdad verdadero verde verdor verdura vereda veredicto verga vergel verguenza veridico
verificar verja vermut verosimil verraco verruga versar versatil version verso vertebra verter vertical
vertice vertiente vertiginoso vertigo vesicula vespertino vestal vestidura vestido vestigio vestimenta vestir vestuario
veta vetar veterano veterinario veto vetusto vez via viable viaducto viajar viaje viajero
vial vianda vibora vibrar vicario vicio vicioso vicisitud victima victor victoria vicuna vid
vida video vidriero vidrio vieja viejo viento vientre viernes viga vigente vigia vigilar
vigor vigoroso vihuela vil vileza villa villancico villano vilo vinagre vinculo vindicar vino
vina vinedo viola violacion violar violencia violento violeta violin viperino virar virgen virginal
virginidad viril virola virrey virtual virtud virtuoso viruela virus visado visar viscera visera
visible vision visitar visita vislumbrar viso vison visor vista vistazo visto vistoso visual
vital vitalidad vitamina vitela vitorear vitral vitrina viuda viudez viudo vivacidad vivaracha vivaz
vivero viveza vivienda vivir vivo vizconde vocablo vocabulario vocacion vocal vocalizar vocear vociferar
volar volatin volcan volcar volea voleo volframio voluntad voluntario volver vomitar vomito voracidad
voragine voraz vos vosotros votar voto voz vuelco vuelo vuelta vuestro vulgar vulgo vulnerable
yacer yacimiento yegua yema yermo yerno yerro yeso yo yodo yoga yogur yuca yugo
yunque yunta yuxtaponer
zafarrancho zafiro zafio zaga zagal zaguero zahori zalamero zamarra zambo zambullir zanahoria zanca
zancada zanco zancudo zanganear zangano zanja zapatear zapatero zapatilla zapato zaque zar zaranda
zarandear zarpa zarpar zarpazo zarza zarzal zarzamora zarzuela zas zebra zepelín zeta zigzaguear
zigzag zinc zocalo zodiaco zona zonzo zopenco zoquete zorra zorro zozobra zueco zumbido
zumbar zumo zuncho zurcir zurdo zurra zurrar zurron zutano
`;

const EN_RAW = `
able about above abroad absent absorb abstract absurd abuse accent accept access accident account
accuse achieve acid acoustic acquire across act action active actor actual adapt add addict
address adjust admire admit adopt adult advance advice advise affair affect afford afraid after
again against age agency agenda agent agree ahead aim air aircraft airline airport alarm
album alcohol alert alien align alike alive all allow almost alone along aloud already
also alter always amateur amazing ambient among amount amusing analyze anchor ancient angel
anger angle angry animal ankle announce annual another answer ant antenna antique anxiety any
apart apology appear apple apply appoint approach approve april arch architect area arena argue
arise arm armor army around arrange arrest arrive arrow art article artist artwork aside
ask aspect assault assert assess asset assign assist assume assure astonish athlete atom
attack attempt attend attitude attract auction audit august aunt author auto autumn avail
avenue average avoid awake award aware away awesome awful awkward axis
baby back background backup backward bacon badge badly bag baggage bake balance balcony ball
ballet balloon ballot bamboo banana band bandage bang bank banner bar bare bargain bark
barn barrel base baseball basic basin basis basket bass bat batch bath bathe battle
bay beach beacon bead beak beam bean bear beard beast beat beauty because become
bed bedroom bee beef beer before begin behalf behave behind belief believe bell belly
belong below belt bench bend beneath benefit berry beside best bet better between beyond
bicycle bid big bike bill billion bin bind biology bird birth biscuit bit bite
bitter black blade blame blank blanket blast blaze bleach bleed blend bless blind blink
bliss block blonde blood bloom blossom blow blue bluff blunt blur blush board boast
boat body boil bold bolt bomb bond bone bonus book boom boost boot border
bore born borrow boss both bother bottle bottom bounce bound bow bowl box boy
brain brake branch brand brass brave bread break breakfast breath breathe breed breeze brew
brick bride bridge brief bright brilliant bring brisk broad broccoli broke broken bronze brook
broom brother brown browse brush bubble bucket bud budget buffalo buffer bug build bulb
bulk bull bullet bulletin bump bunch bundle burden bureau burn burst bury bus bush
business busy butter butterfly button buy buzz
cabin cabinet cable cactus cafe cage cake calculate calendar calf call calm camera camp
campus can canal cancel cancer candidate candle candy cane cannon canoe canopy canvas canyon
cap capable capacity cape capital captain capture car carbon card care career careful cargo
carpet carriage carrot carry cart carve case cash casino cast castle casual cat catalog
catch category cattle cause caution cave cease ceiling celebrate cell cello cement cemetery
census center central century ceramic cereal certain chain chair chalk challenge chamber champ
champion chance change channel chaos chapter character charge charity charm chart chase chat
cheap cheat check cheek cheer cheese chef chemical cherry chest chew chick chicken chief
child childhood chill chimney chin chip chocolate choice choir choose chop chorus chosen chrome
chunk church cigar cinema circle circuit circulate circus citizen city civic civil claim clamp
clan clap clarify clarity clash clasp class classic classify clause claw clay clean clear
clerk clever click client cliff climate climb cling clinic clip cloak clock clone close
closet cloth cloud clown club clue clump cluster clutch coach coal coast coat cobra
cockpit coconut code coffee coil coin cold collapse collar collect college collide colony color
column combat combine come comedy comfort comic command comment commerce commit common compact
company compare compass compel compete compile complain complete complex comply compose compound
compress comprise compute conceal concede concept concern concert conclude concrete condemn condition
conduct cone confer confess confide confirm conflict conform confront confuse connect conquer consent
conserve consider consist console constant construct consult consume contact contain content contest
context continue contract contrast control convert convey convict convince cook cookie cool cooperate
cope copper copy coral cord core cork corn corner corporate correct correspond corridor corrupt
costume cozy cottage cotton couch cough could council count counter country county couple courage
course court cousin cover cow coward coyote crab crack cradle craft cram crane crash
crate crawl crazy cream create creature credit creek creep crew cricket crime crisp critic
crop cross crouch crowd crown crucial crude cruel cruise crumble crunch crush crust cry
crystal cube cucumber cue cuff culture cup cupboard curb cure curiosity curious curl current
curtain curve cushion custom customer cut cute cycle cylinder
dad daily dairy dam damage damp dance danger dare dark darling dart dash data
database date daughter dawn day dead deadline deal dean dear death debate debt decade
decay decent decide decimal decision deck declare decline decorate decrease dedicate deep defeat
defend defense define definite degree delay delete delicate delight deliver demand democracy demon
denial dense dental deny depart depend depict deploy deposit depress depth deputy derive describe
desert deserve design desire desk despair despite destroy detail detect determine develop device
devil devote diagram dial diamond diary dice dictate dictionary die diet differ different difficult
dig digest digital dignity dilemma dilute dim dimension dine dinner dinosaur dip diploma direct
director dirt dirty disagree disappear disaster disc discard discern discipline disclose discount discover
discuss disease disgust dish disk dismiss disorder display dispose dispute distance distant distinct
distort distract distribute district disturb dive diverse divide divine division divorce dizzy do
dock doctor document dog doll dollar dolphin domain dome domestic dominant donate done donkey
donor door dose dot double doubt dough dove down dozen draft drag dragon drain
drama dramatic draw drawer drawing dread dream dress drift drill drink drip drive driver
drop drought drown drug drum dry duck due duel dull dumb dump dune dungeon
during dust dusty duty dwarf dwell dynamic
each eager eagle ear early earn earth ease east easy eat echo eclipse ecology
economy edge edit edition editor educate effect effort egg eight either elbow elder
elect electric elegant element elephant elevate eleven elite else embark embed embody embrace
emerge emotion emphasis employ empower empty enable enact enclose encounter encourage end endless
endorse endure enemy energy enforce engage engine engineer enhance enjoy enlarge enormous enough
enroll ensure enter enterprise entertain entire entity entrance entry envelope envy episode equal
equip equity era erase erect erode error erupt escape escort especially essay essence
establish estate estimate eternal ethics ethnic evade evaluate even evening event eventual ever
every evidence evil evoke evolve exact exam examine example exceed excel except excess
exchange excite exclude excuse execute exercise exhaust exhibit exist exit expand expect expense
experience experiment expert explain explode explore export expose express extend extent external extra
extract extreme eye
fabric face facility fact factor factory faculty fade fail faint fair faith fake fall
false fame familiar family famous fan fancy fantastic far fare farm fashion fast fasten
fat fatal fate father fatigue fault favor favorite fax fear feast feather feature february
federal fee feed feel fellow female fence ferry festival fetch fever few fiber fiction
field fierce fifteen fifth fifty fight figure file fill film filter final finance find
fine finger finish fire firm first fiscal fish fist fit five fix flag flame
flash flat flavor flaw flee fleet flesh flex flight fling flip float flock flood
floor flour flow flower fluid flush flute fly foam focus fog fold folk follow
fond food fool foot football forbid force forecast foreign forest forever forget forgive fork
form formal format former formula fort forth fortune forty forward fossil foster found fountain
four fourth fox fraction fragile frame frank fraud free freedom freeze freight french frequent
fresh friction friday friend fright fringe frog from front frost frown frozen fruit frustrate
fuel fulfill full fun function fund fundamental funeral funny fur furious furnace furnish further
fury fuse future
gadget gain galaxy gallery gallon gallop gamble game gang gap garage garbage garden garlic
garment gas gasp gate gather gauge gaze gear gender general generate generous genius gentle
genuine gesture get ghost giant gift giggle ginger giraffe girl give glad glance glare
glass gleam glide glimpse glitter global globe gloom glory gloss glove glow glue go
goal goat god gold golden golf gone good goodbye goose gossip govern government grab
grace grade gradual grain grand grant grape graph grasp grass grateful grave gravel gravity
gray graze great greed greedy green greet grief grill grim grin grind grip groan
grocery groom groove gross ground group grow growl growth guard guess guest guide guilt
guitar gulf gulp gun guru gust gut guy gym
habit habitat hack hail hair half hall halt hammer hamster hand handle hang happen
happy harbor hard hardly hardware harm harmony harness harsh harvest haste hat hatch hate
haul haunt have hawk hay hazard haze head heal health heap hear heart heat
heaven heavy hedge heel height heir helicopter hell hello helmet help hemisphere hen hence
herald herb herd here hero hesitate hidden hide high highway hike hill him hint
hip hire his history hit hobby hockey hold hole holiday hollow holly home honest
honey honor hood hook hop hope horizon horn horror horse hospital host hostage hostile
hot hotel hour house hover how however howl hub huddle hug huge human humble
humor hundred hunger hungry hunt hurdle hurl hurry hurt husband hush hybrid hymn hype
ice icon idea ideal identify idle ignore ill illegal illness illusion illustrate image imagine
imitate immediate immense immune impact impair impart impatient impel implement imply import impose
impress improve impulse in inch incident include income increase indeed index indicate indoor induce
industry infant infect infer infinite inflate inflict influence inform infra infuse genius inhabit inhale
inherit initial inject injure ink inland inlet inner innocent input inquire insect insert inside
insist inspect inspire install instance instant instead instinct instruct instrument intact intake integrate
intellect intend intense intent interact interest interfere interior internal interpret interrupt interval
interview intimate into introduce invade invalid invent invest investigate invite involve inward iron
irony island isolate issue item ivory
jacket jade jail jam jar jaw jazz jealous jeans jelly jerk jet jewel job
join joint joke jolly journal journey joy judge judgment juice juicy jump junction june
jungle junior junk jury just justice justify
keen keep kennel kept kernel kettle key keyboard kick kid kidnap kidney kill kilo
kilogram kilometer kind kindle king kingdom kiss kit kitchen kite kitten kiwi knee kneel
knew knife knight knit knob knock knot know knowledge known
label labor laboratory lace lack ladder lady lag lake lamb lame lamp lance land
landscape lane language lantern lap laptop large laser last late lately later latest latin
latter laugh launch laundry lava law lawn lawsuit lawyer lay layer lazy lead leader
leaf league leak lean leap learn lease least leather leave lecture ledge left leg
legacy legal legend leisure lemon lend length lens leopard less lesson let letter level
lever liable liberal liberty library license lid lie life lift light like likely limb
limit limp line linear linen linger link lion lip liquid list listen literal literary
little live lively liver living lizard load loaf loan lobby local locate lock lodge
loft log logic logo lonely long look loop loose loot lord lorry lose loss
lost lot lotion loud lounge love lovely lover low lower loyal luck lucky luggage
lumber lunar lunch lung lure lurk lush luxury lyric
machine mad madam made magazine magic magnet magnificent maid mail main mainly maintain major
majority make male mall mama manage manager mandarin mandate mane mango manner manor mansion
mantle manual manufacture many map maple marble march margin marine mark market marriage marry
marsh mart martial marvel mask mass massive master match mate material math matrix matter
mature maximum may maybe mayor maze meadow meal mean meaning meanwhile measure meat mechanic
medal media medical medicine medium meet melody melt member memory mend mental mention menu
merchant mercy mere merge merit merry mesh mess message metal meter method metric metro
mice middle midnight might mild mile milk mill million mimic mind mine mineral mingle
minimal minimum minister minor minority mint minus minute miracle mirror mirth misery miss missile
mission mist mistake mix mixture moan moat mobile mock mode model moderate modern modest
modify module moist mold molecule moment monarch monday money monitor monkey monster month mood
moon moral more morning mortal mortar mosaic mosque most motel mother motion motive motor
mount mountain mouse mouth move movement movie much mud muffin mug multiple multiply mum
mumble mummy municipal murder murmur muscle museum mushroom music musical musician must mustard mute
mutter mutual mystery myth
nail naive naked name nap napkin narrow nasty nation native natural nature naval navigate
navy near nearby nearly neat necessary neck need needle negative neglect neighbor neither nephew
nerve nervous nest net network neutral never new news newspaper next nice nick nickel
niece night nightmare nine nineteen ninety ninth nitrogen no noble nobody nod noise noisy
nomad nominal none noodle noon nor norm normal north nose notable note nothing notice
notify notion noun novel november now nowhere nuclear nude nudge null number numerous nurse
nut nylon
oak oar oasis oat oath obey object oblige obscure observe obsess obtain obvious occasion
occupy occur ocean october odd odor off offend offer office officer official often oil
okay old olive olympic omega omen omit once one onion online only onto open
opera operate opinion opponent opportunity oppose optic optical optimal option oracle orange orbit orchard
order ordinary ore organ organic organize orient origin original ornament orphan ostrich other ought
ounce our out outcome outdoor outer outfit outlet outline output outrage outside oval oven
over overall overcome overflow overhead overlap overlook overnight oversee overture owe owl own owner
oxygen oyster
pace pack package packet pad paddle page paid pail pain paint pair palace pale
palm pan pancake panel panic panther pants paper parade parcel pardon parent park parrot
part partial particle particular partner party pass passage passenger passion passive passport past pasta
paste pastor pastry pat patch patent path patience patient patrol patron pattern pause pave
paw pawn pay payment peace peach peak peanut pear pearl peasant pebble pecan pedal
pedestrian peek peel peer peg pelican pellet pen penalty pencil pendulum penguin penny people
pepper per perceive percent perception perch perfect perform perfume perhaps period perish permanent permit
persist person personal persuade pest pet petal petition petrol petty phantom phase pheasant phenomenon
philosophy phone photo phrase physical piano pick pickle picnic picture pie piece pierce pig
pigeon pike pile pilgrim pill pillar pillow pilot pin pinch pine pink pint pioneer
pipe pirate pistol pit pitch pitcher pity pixel pizza place placid plague plain plan
plane planet plank plant plasma plaster plastic plate plateau platform platinum play player playground
plaza plea plead pleasant please pleasure pledge plenty plight plot plow plug plum plumb
plumber plume plunge plural plus plush pocket pod poem poet poetry point poison poke
polar pole police policy polish polite poll pollen pollute polo pond ponder pony pool
poor pop popcorn pope popular population porch pore pork port portable portal porter portion
portrait pose position positive possess possible post postage postal poster pot potato potential pottery
pouch poultry pound pour poverty powder power practical practice praise prank pray prayer preach
precede precious precise predict prefer prefix pregnant prejudice premier premise premium prepare prescribe presence
present preserve preside press pressure prestige presume pretend pretty prevail prevent previous prey price
pride priest primary prime primitive prince princess principal principle print prior prison privacy private
privilege prize pro probable problem proceed process proclaim produce product profession professor profile profit
program progress project prolong promise promote prompt proof propel proper property prophet propose prospect
protect protein protest proud prove provide province provision provoke prowl prune pry psalm pub
public publish pudding puddle puff pull pulp pulse pump pumpkin punch punctual punish punk
pupil puppet puppy purchase pure purple purpose purse pursue push put puzzle pyramid
quack quad quail quake qualify quality quantify quantity quarrel quart quarter quartz queen queer
quell quench query quest question queue quick quiet quill quilt quirk quit quite quiver
quiz quota quote
rabbit race racial rack radar radial radiant radiate radical radio radish radius raffle raft
rag rage raid rail rain rainbow raise rake rally ram ramble ramp ranch random
range rank ransom rapid rare rarely rash rat rate rather ratio ration rational rattle
rave raven raw ray razor reach react read ready real realistic reality realize really
realm reap rear reason rebel rebuild recall receipt receive recent recipe recite reckon reclaim
recognize recommend record recover recruit red reduce reed reef reel refer refine reflect reform
refresh refuge refund refuse regain regard regime region register regret regular regulate reign reinforce
reject relate relation relative relax release relevant reliable relief relieve religion rely remain remark
remedy remember remind remote remove render renew rent repair repeat replace reply report represent
reproduce republic request require rescue research resemble resent reserve reside resign resist resolve resort
resource respect respond response responsibility rest restaurant restore restrain restrict result resume retail retain
retire retreat retrieve return reveal revenge revenue reverse review revise revive reward rhetoric rhyme
rhythm rib ribbon rice rich rid riddle ride ridge rifle right rigid rigor rim
ring rinse riot rip ripe ripple rise risk ritual rival river road roam roar
roast rob robe robin robot robust rock rocket rod rodeo rogue role roll roller
roman romance romantic roof rook rookie room rooster root rope rose roster rot rotate
rotten rough round route routine rover row royal rub rubber rubbish ruby rudder rude
rug rugged ruin rule ruler rumble rumor run rung runner runway rural rush rust
rustic
sack sacred sad saddle safari safe safety saga sage sail sailor saint sake salad
salary sale salmon salon salt salute salvage same sample sand sandal sandwich sane sang
santa sap sapphire sarcasm sardine sash satellite satisfy saturate saturday sauce saucer sausage savage
save savior savor saw say scale scalp scam scan scandal scant scar scarce scare
scarf scarlet scatter scene scent schedule scheme scholar school science scientific scientist scissor scoop
scope score scorn scorpion scout scowl scramble scrap scrape scratch scream screen screw scribble
script scroll scrub scrutinize sculpt sculpture sea seal seam search season seat second secret
secretary section sector secure security see seed seek seem seen segment seize seldom select
self sell semester senate senator send senior sense sensitive sentence separate september sequence serene
series serious sermon serpent servant serve service session set settle seven seventeen seventy several
severe sew sex shade shadow shaft shake shall shallow sham shame shape share shark
sharp shatter shave shawl she shear shed sheep sheer sheet shelf shell shelter shepherd
shield shift shine shiny ship shirt shiver shock shoe shoot shop shore short shortly
shot should shoulder shout shove shovel show shower shred shriek shrill shrimp shrine shrink
shrub shrug shudder shuffle shun shut shutter shuttle shy sibling sick side siege sigh
sight sign signal signature silence silent silk silly silver similar simple simplify simply simulate
sin since sincere sing single sink sip sir siren sister sit site situate six
sixteen sixty size skate sketch ski skid skill skim skin skip skirt skull sky
slab slack slam slander slang slant slap slash slate slave sled sleek sleep sleet
sleeve sleigh slender slice slick slide slight slim slime sling slip slit slogan slope
slot slow slug slum slumber slump slurp slush sly smack small smart smash smear
smell smile smirk smite smoke smooth smother smudge smug snack snag snail snake snap
snare snarl snatch sneak sneer sneeze sniff snip snob snoop snore snorkel snout snow
snub snug soak soap soar sob soccer social society sock socket soda sofa soft
software soil solar sold soldier sole solemn solid solo solution solve somber some somebody
someone something sometimes somewhat somewhere son sonar song sonic soon soot soothe soporific
sore sorrow sorry sort soul sound soup sour source south southern souvenir sovereign sow
space spade span spank spare spark sparkle sparrow sparse spasm spawn speak speaker spear
special species specific specify specimen spectacle spectrum speech speed spell spend sphere spice spider
spike spill spin spinach spinal spindle spine spiral spirit spite splash spleen splendid splendor
split spoil spoke sponge sponsor spoof spook spool spoon sport spot spouse spout sprain
sprawl spray spread spree spring sprinkle sprint sprout spruce spry spud spun spunk spur
spurn spy squad square squash squat squeak squeal squeeze squid squint squire squirm squirrel
squirt stab stable stack stadium staff stage stagger stain stair stake stale stalk stall
stammer stamp stand standard staple star starch stare stark start starve state static station
statue status stay steady steak steal steam steel steep steer stem step stereo stern
stew stick stiff stifle stigma still stilt stimulate sting stink stint stir stitch stock
stocking stomach stomp stone stool stoop stop storage store stork storm story stout stove
stow straddle straight strain strait strand strange stranger strap straw strawberry stray streak stream
street strength stress stretch strict stride strike string strip stripe strive stroke stroll strong
structure struggle strum strut stub stubble stubborn stuck stud student studio study stuff stumble
stump stun stung stunt stupid sturdy stutter style subdue subject sublime submit subordinate subscribe
subsequent subside subsidy substance substantial substitute subtle subtract suburb subway succeed success such suck
sudden suffer suffice sugar suggest suit suitable suite sulfur sullen sultan sum summary summer
summit summon sun sunday sunflower sung sunk sunlight sunny sunrise sunset sunshine super superb
superior superlative supermarket superpose supersonic superstition supervise supper supplement supply support suppose suppress
supreme sure surface surge surgeon surgery surplus surprise surrender surround survey survive suspect suspend
sustain swallow swamp swan swap swarm swat sway swear sweat sweater sweep sweet swell
swept swerve swift swim swine swing swipe swirl swish switch swivel sword swore sworn
swum swung syllable symbol symmetry sympathy symphony symptom sync syndicate syndrome synergy synonym syntax
synthesis synthetic syrup system
table tablet tackle tact tactic tag tail tailor take tale talent talk tall tame
tan tangle tank tap tape taper target tariff tarnish tart task taste tattoo taught
taunt tavern tax taxi tea teach teacher team tear tease tech technical technique technology
tedious teen teenager teeth telegram telegraph telephone telescope television tell temper temple temporary tempt
ten tenant tend tender tendon tennis tenor tense tension tent tenth tenure term terminal
terminate terrace terrain terrible terrific territory terror test testify testimony text textile texture thank
that thaw the theater theft their them theme themselves then theory therapy there thermal
these they thick thief thigh thin thing think third thirst thirsty thirteen thirty this
thorn thorough those though thought thousand thrash thread threat threaten three threshold threw thrift
thrill thrive throat throb throne throng throttle through throw thrust thud thug thumb thump
thunder Thursday thus thwart tick ticket tickle tide tidy tie tier tiger tight tile
till tilt timber time timid tin tingle tinker tinkle tinsel tint tiny tip tiptoe
tire tired tissue title toad toast tobacco today toddler toe together toil toilet token
told tolerate toll tomato tomb tomorrow ton tone tongue tonight too took tool toot
tooth top topic topple torch tore torment tornado torpedo torrent torso tortilla tortoise toss
total totem touch tough tour tourist tournament tow toward towel tower town toxic toy
trace track tract tractor trade tradition traffic tragedy trail train trait traitor tram tramp
trample trance tranquil transact transfer transform transit translate transmit transparent transplant transport trap trash
trauma travel tray tread treasure treat treaty tree trek tremble tremendous tremor trench trend
trestle trial triangle tribe tribute trick trickle tricycle tried trifle trigger trill trim trinity
trio trip triple tripod triumph trivial troll trolley trombone troop trophy tropic trot trouble
trough troupe trouser trout truce truck trudge true truly trump trumpet trunk trust truth
try tub tube tuck Tuesday tuft tug tulip tumble tummy tumor tune tungsten tunic
tunnel turban turbine turbulent turf turkey turmoil turn turnip turret turtle tusk tutor tux
tuxedo twang tweak tweed tweet twelve twenty twice twig twilight twin twine twinge twinkle
twirl twist twitch two tycoon type typical tyrant
ugly ultimate umbrella umpire unable unaffected unanimous unarmed unashamed unattached unaware unbalanced unbearable
unbeaten unbelievable unbiased unbound unbroken uncertain unchanged unchecked uncle unclean unclear uncomfortable uncommon
unconscious uncover undecided under undergo underground underline underlying undermine underneath understand undertake undo
undoubted uneasy unequal uneven unexpected unfair unfaithful unfamiliar unfavorable unfinished unfit unfold unfortunate
unfriendly unhappy unhealthy uniform unify union unique unit unite universe university unjust unkind
unknown unlawful unless unlike unlikely unlimited unload unlock unlucky unnecessary unpleasant unplug unpopular
unravel unreal unreasonable unrelated unreliable unresolved unrest unroll unruly unsafe unsatisfactory unscathed unseen
unselfish unsettle unsigned unskilful unsolved unstable unsteady unstuck unsuccessful unsuitable unsure untamed untangle
until untidy untimely unto untold untouchable untouched untrained unused unusual unveil unwilling unwind
unwise unworthy up update upgrade uphold upkeep uplift upon upper upright uproar uproot upset
upside upstairs upstart upstream uptake uptown upward urban urge urgent urine usable usage use
useful useless user usher usual usurp utensil utility utilize utmost utter
vacant vacate vacation vaccine vacuum vague vain vale valentine valiant valid valley valor valuable
value valve vampire van vandal vanilla vanish vanity vanquish vapor variable variant variation variety
various varnish vary vase vast vat vault vaunt veal vector veer vegan vegetable vehicle
veil vein velocity velvet vend vendor veneer venom vent ventilate venture venue verb verbal
verdict verge verify vermin vernacular versatile verse version versus vertebra vertical vertigo very vessel
vest vestige veteran veto vex via viable viaduct vial vibrant vibrate vicar vice vicinity
vicious victim victor victory video view vigil vigor vile villa village villain vine vinegar
vineyard vintage viola violate violet violin viper viral virgin virtual virtue virus visa visage
visceral vise visible vision visit visitor visor vista visual vital vitamin vivid vixen vocal
vocation vodka vogue voice void volatile volcano volley volt voltage volume voluntary volunteer vomit
voodoo vortex vote voter vouch vow vowel voyage vulgar vulnerable vulture
wad waddle wade wafer waffle wag wage wager wagon waist wait waiter waive wake
walk wall wallet wallop wallow walnut walrus waltz wand wander wane want war ward
warden wardrobe ware warehouse warm warmth warn warp warrant warrior wart wary wash wasp
waste watch water waterfall watermelon waterproof watt wave waver wax way weak wealth wealthy
weapon wear weary weather weave web wed wedding wedge Wednesday weed week weekend weekly
weep weigh weight weird welcome weld welfare well went wept were west western wet
whale wharf what wheat wheel wheeze whelp when where whereas whereby wherein whether which
whiff while whim whimper whimsical whine whinny whip whir whirl whisk whisker whiskey whisper
whistle white whittle who whoever whole wholesale wholesome whom whose why wick wicked wicker
wicket wide widen widow width wield wife wig wiggle wild wilderness wildlife wile will
willing willow wilt wily win wince winch wind window windy wine wing wink winner
winter wipe wire wisdom wise wish wisp wistful wit witch with withdraw wither withhold
within without witness witty wizard wobble woe wok woke wolf woman wonder wonderful wood
wooden woodpecker wool woolen word work worker world worm worn worry worse worship worst
worth worthy would wound wove woven wow wrack wrap wrath wreak wreath wreck wrench
wrest wrestle wretch wriggle wring wrinkle wrist write writer writhe wrong wrote wrought wrung
wry
yacht yak yam yank yard yarn yawn year yearly yearn yeast yell yellow yelp
yes yesterday yet yield yoga yogurt yoke yolk yonder you young youngster your yours
yourself youth yowl yucca yule
zany zap zeal zealous zebra zenith zero zest zigzag zinc zing zip zipper zodiac
zombie zone zoo zoom zucchini
`;

function normalizeWord(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
}

function buildDict(raw: string): Set<string> {
  const set = new Set<string>();
  for (const token of raw.split(/\s+/)) {
    const w = normalizeWord(token);
    if (w.length >= 3) {
      set.add(w);
    }
  }
  return set;
}

export const ES_DICT: Set<string> = buildDict(ES_RAW);
export const EN_DICT: Set<string> = buildDict(EN_RAW);

const ES_LIST: string[] = Array.from(ES_DICT);
const EN_LIST: string[] = Array.from(EN_DICT);

// Precompute fragment -> matching words index for fast prompt generation & example lookup.
type FragmentIndex = Map<string, string[]>;

function buildFragmentIndex(words: string[]): FragmentIndex {
  const index: FragmentIndex = new Map();
  for (const w of words) {
    const seen = new Set<string>();
    for (let len = 1; len <= 3; len++) {
      for (let i = 0; i <= w.length - len; i++) {
        const frag = w.slice(i, i + len);
        if (seen.has(frag)) continue;
        seen.add(frag);
        let list = index.get(frag);
        if (!list) {
          list = [];
          index.set(frag, list);
        }
        list.push(w);
      }
    }
  }
  return index;
}

const ES_INDEX = buildFragmentIndex(ES_LIST);
const EN_INDEX = buildFragmentIndex(EN_LIST);

function getActiveLists(lang: WordBombLang): { words: string[]; index: FragmentIndex } {
  if (lang === 'es') return { words: ES_LIST, index: ES_INDEX };
  if (lang === 'en') return { words: EN_LIST, index: EN_INDEX };
  // For 'both', merge lazily on demand via helper
  return { words: [...ES_LIST, ...EN_LIST], index: ES_INDEX };
}

export function getMatchesForFragment(
  fragment: string,
  lang: WordBombLang,
  usedWords?: Set<string>
): string[] {
  const normFrag = normalizeWord(fragment);
  if (!normFrag) return [];
  const collect = (idx: FragmentIndex): string[] => idx.get(normFrag) ?? [];
  let matches: string[];
  if (lang === 'es') {
    matches = collect(ES_INDEX);
  } else if (lang === 'en') {
    matches = collect(EN_INDEX);
  } else {
    const merged = new Set<string>([...collect(ES_INDEX), ...collect(EN_INDEX)]);
    matches = Array.from(merged);
  }
  if (!usedWords || usedWords.size === 0) return matches;
  return matches.filter((w) => !usedWords.has(w));
}

/**
 * Generates a playable 1-, 2-, or 3-letter prompt guaranteed to have enough unused dictionary matches.
 */
export function generateWordBombPrompt(
  lang: WordBombLang,
  difficultyScale: number,
  roundNum: number,
  usedWords: Set<string>,
  rng: () => number = Math.random
): WordBombPrompt {
  // Determine target fragment length: 1, 2, or 3 letters
  let targetLen: 1 | 2 | 3 = 2;
  const roll = rng();
  if (roundNum <= 2 && difficultyScale < 1.0) {
    targetLen = roll < 0.35 ? 1 : 2;
  } else if (difficultyScale >= 1.2 || roundNum >= 8) {
    targetLen = roll < 0.55 ? 3 : 2;
  } else {
    targetLen = roll < 0.18 ? 1 : roll < 0.72 ? 2 : 3;
  }

  const minMatches = targetLen === 1 ? 40 : targetLen === 2 ? 18 : 8;
  const { index } = getActiveLists(lang);

  // Build candidate pool from active dictionary
  const candidates: { frag: string; matches: string[] }[] = [];
  const fragKeys =
    lang === 'both'
      ? Array.from(new Set([...ES_INDEX.keys(), ...EN_INDEX.keys()]))
      : Array.from(index.keys());

  for (const frag of fragKeys) {
    if (frag.length !== targetLen) continue;
    const matches = getMatchesForFragment(frag, lang, usedWords);
    if (matches.length >= minMatches) {
      candidates.push({ frag, matches });
    }
  }

  // Fallback to 2-letter if 3-letter pool ever gets exhausted in very long infinite runs
  if (candidates.length === 0) {
    for (const frag of fragKeys) {
      if (frag.length !== 2) continue;
      const matches = getMatchesForFragment(frag, lang, usedWords);
      if (matches.length >= 4) {
        candidates.push({ frag, matches });
      }
    }
  }

  // Final safety fallback
  if (candidates.length === 0) {
    return {
      fragment: 'A',
      length: 1,
      matchCount: 100,
      examples: ['CASA', 'AGUA', 'TIME'],
    };
  }

  const picked = candidates[Math.floor(rng() * candidates.length)];
  const sampleExamples: string[] = [];
  const step = Math.max(1, Math.floor(picked.matches.length / 4));
  for (let i = 0; i < picked.matches.length && sampleExamples.length < 3; i += step) {
    sampleExamples.push(picked.matches[i].toUpperCase());
  }

  return {
    fragment: picked.frag.toUpperCase(),
    length: targetLen,
    matchCount: picked.matches.length,
    examples: sampleExamples,
  };
}

/**
 * Validates any player-submitted word against the active dictionary (ES, EN, or both)
 * and checks that it contains the target 1-3 letter fragment and hasn't been used yet.
 */
export function validateWordBombSubmission(
  rawInput: string,
  fragment: string,
  lang: WordBombLang,
  usedWords: Set<string>
): WordValidationResult {
  const normalized = normalizeWord(rawInput);
  if (!normalized) {
    return { valid: false, normalized, reason: 'empty' };
  }
  if (normalized.length < 3) {
    return { valid: false, normalized, reason: 'too_short' };
  }

  const normFrag = normalizeWord(fragment);
  const matchIndex = normalized.indexOf(normFrag);
  if (matchIndex === -1) {
    return { valid: false, normalized, reason: 'missing_fragment' };
  }

  if (usedWords.has(normalized)) {
    return { valid: false, normalized, reason: 'already_used', matchIndex };
  }

  const inEs = ES_DICT.has(normalized);
  const inEn = EN_DICT.has(normalized);

  if (lang === 'es' && inEs) {
    return { valid: true, normalized, matchedLang: 'es', matchIndex };
  }
  if (lang === 'en' && inEn) {
    return { valid: true, normalized, matchedLang: 'en', matchIndex };
  }
  if (lang === 'both' && (inEs || inEn)) {
    return { valid: true, normalized, matchedLang: inEs ? 'es' : 'en', matchIndex };
  }

  return { valid: false, normalized, reason: 'not_in_dict', matchIndex };
}
