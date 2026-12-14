#include "json.js";
#target photoshop

var LogFactory=function(file,write,store,level,defaultStatus,continuing){if(file&&(file.constructor===String||file.constructor===File)){file={file:file};}else if(!file)file={file:{}};write=(file.write!==undefined)?file.write:write;if(write===undefined){write=true;}store=(file.store!==undefined)?file.store||false:store||false;level=(file.level!==undefined)?file.level:level;defaultStatus=(file.defaultStatus!==undefined)?file.defaultStatus:defaultStatus;if(defaultStatus===undefined){defaultStatus='LOG';}continuing=(file.continuing!==undefined)?file.continuing:continuing||false;file=file.file||{};var stack,times,logTime,logPoint,icons,statuses,LOG_LEVEL,LOG_STATUS;stack=[];times=[];logTime=new Date();logPoint='Log Factory Start';icons={"1":"\ud83d\udd50","130":"\ud83d\udd5c","2":"\ud83d\udd51","230":"\ud83d\udd5d","3":"\ud83d\udd52","330":"\ud83d\udd5e","4":"\ud83d\udd53","430":"\ud83d\udd5f","5":"\ud83d\udd54","530":"\ud83d\udd60","6":"\ud83d\udd55","630":"\ud83d\udd61","7":"\ud83d\udd56","730":"\ud83d\udd62","8":"\ud83d\udd57","830":"\ud83d\udd63","9":"\ud83d\udd58","930":"\ud83d\udd64","10":"\ud83d\udd59","1030":"\ud83d\udd65","11":"\ud83d\udd5a","1130":"\ud83d\udd66","12":"\ud83d\udd5b","1230":"\ud83d\udd67","AIRPLANE":"\ud83d\udee9","ALARM":"\u23f0","AMBULANCE":"\ud83d\ude91","ANCHOR":"\u2693","ANGRY":"\ud83d\ude20","ANGUISHED":"\ud83d\ude27","ANT":"\ud83d\udc1c","ANTENNA":"\ud83d\udce1","APPLE":"\ud83c\udf4f","APPLE2":"\ud83c\udf4e","ATM":"\ud83c\udfe7","ATOM":"\u269b","BABYBOTTLE":"\ud83c\udf7c","BAD:":"\ud83d\udc4e","BANANA":"\ud83c\udf4c","BANDAGE":"\ud83e\udd15","BANK":"\ud83c\udfe6","BATTERY":"\ud83d\udd0b","BED":"\ud83d\udecf","BEE":"\ud83d\udc1d","BEER":"\ud83c\udf7a","BELL":"\ud83d\udd14","BELLOFF":"\ud83d\udd15","BIRD":"\ud83d\udc26","BLACKFLAG":"\ud83c\udff4","BLUSH":"\ud83d\ude0a","BOMB":"\ud83d\udca3","BOOK":"\ud83d\udcd5","BOOKMARK":"\ud83d\udd16","BOOKS":"\ud83d\udcda","BOW":"\ud83c\udff9","BOWLING":"\ud83c\udfb3","BRIEFCASE":"\ud83d\udcbc","BROKEN":"\ud83d\udc94","BUG":"\ud83d\udc1b","BUILDING":"\ud83c\udfdb","BUILDINGS":"\ud83c\udfd8","BULB":"\ud83d\udca1","BUS":"\ud83d\ude8c","CACTUS":"\ud83c\udf35","CALENDAR":"\ud83d\udcc5","CAMEL":"\ud83d\udc2a","CAMERA":"\ud83d\udcf7","CANDLE":"\ud83d\udd6f","CAR":"\ud83d\ude98","CAROUSEL":"\ud83c\udfa0","CASTLE":"\ud83c\udff0","CATEYES":"\ud83d\ude3b","CATJOY":"\ud83d\ude39","CATMOUTH":"\ud83d\ude3a","CATSMILE":"\ud83d\ude3c","CD":"\ud83d\udcbf","CHECK":"\u2714","CHEQFLAG":"\ud83c\udfc1","CHICK":"\ud83d\udc25","CHICKEN":"\ud83d\udc14","CHICKHEAD":"\ud83d\udc24","CIRCLEBLACK":"\u26ab","CIRCLEBLUE":"\ud83d\udd35","CIRCLERED":"\ud83d\udd34","CIRCLEWHITE":"\u26aa","CIRCUS":"\ud83c\udfaa","CLAPPER":"\ud83c\udfac","CLAPPING":"\ud83d\udc4f","CLIP":"\ud83d\udcce","CLIPBOARD":"\ud83d\udccb","CLOUD":"\ud83c\udf28","CLOVER":"\ud83c\udf40","CLOWN":"\ud83e\udd21","COLDSWEAT":"\ud83d\ude13","COLDSWEAT2":"\ud83d\ude30","COMPRESS":"\ud83d\udddc","CONFOUNDED":"\ud83d\ude16","CONFUSED":"\ud83d\ude15","CONSTRUCTION":"\ud83d\udea7","CONTROL":"\ud83c\udf9b","COOKIE":"\ud83c\udf6a","COOKING":"\ud83c\udf73","COOL":"\ud83d\ude0e","COOLBOX":"\ud83c\udd92","COPYRIGHT":"\u00a9","CRANE":"\ud83c\udfd7","CRAYON":"\ud83d\udd8d","CREDITCARD":"\ud83d\udcb3","CROSS":"\u2716","CROSSBOX:":"\u274e","CRY":"\ud83d\ude22","CRYCAT":"\ud83d\ude3f","CRYSTALBALL":"\ud83d\udd2e","CUSTOMS":"\ud83d\udec3","DELICIOUS":"\ud83d\ude0b","DERELICT":"\ud83c\udfda","DESKTOP":"\ud83d\udda5","DIAMONDLB":"\ud83d\udd37","DIAMONDLO":"\ud83d\udd36","DIAMONDSB":"\ud83d\udd39","DIAMONDSO":"\ud83d\udd38","DICE":"\ud83c\udfb2","DISAPPOINTED":"\ud83d\ude1e","CRY2":"\ud83d\ude25","DIVISION":"\u2797","DIZZY":"\ud83d\ude35","DOLLAR":"\ud83d\udcb5","DOLLAR2":"\ud83d\udcb2","DOWNARROW":"\u2b07","DVD":"\ud83d\udcc0","EJECT":"\u23cf","ELEPHANT":"\ud83d\udc18","EMAIL":"\ud83d\udce7","ENVELOPE":"\ud83d\udce8","ENVELOPE2":"\u2709","ENVELOPE_DOWN":"\ud83d\udce9","EURO":"\ud83d\udcb6","EVIL":"\ud83d\ude08","EXPRESSIONLESS":"\ud83d\ude11","EYES":"\ud83d\udc40","FACTORY":"\ud83c\udfed","FAX":"\ud83d\udce0","FEARFUL":"\ud83d\ude28","FILEBOX":"\ud83d\uddc3","FILECABINET":"\ud83d\uddc4","FIRE":"\ud83d\udd25","FIREENGINE":"\ud83d\ude92","FIST":"\ud83d\udc4a","FLOWER":"\ud83c\udf37","FLOWER2":"\ud83c\udf38","FLUSHED":"\ud83d\ude33","FOLDER":"\ud83d\udcc1","FOLDER2":"\ud83d\udcc2","FREE":"\ud83c\udd93","FROG":"\ud83d\udc38","FROWN":"\ud83d\ude41","GEAR":"\u2699","GLOBE":"\ud83c\udf0d","GLOWINGSTAR":"\ud83c\udf1f","GOOD:":"\ud83d\udc4d","GRIMACING":"\ud83d\ude2c","GRIN":"\ud83d\ude00","GRINNINGCAT":"\ud83d\ude38","HALO":"\ud83d\ude07","HAMMER":"\ud83d\udd28","HAMSTER":"\ud83d\udc39","HAND":"\u270b","HANDDOWN":"\ud83d\udc47","HANDLEFT":"\ud83d\udc48","HANDRIGHT":"\ud83d\udc49","HANDUP":"\ud83d\udc46","HATCHING":"\ud83d\udc23","HAZARD":"\u2623","HEADPHONE":"\ud83c\udfa7","HEARNOEVIL":"\ud83d\ude49","HEARTBLUE":"\ud83d\udc99","HEARTEYES":"\ud83d\ude0d","HEARTGREEN":"\ud83d\udc9a","HEARTYELLOW":"\ud83d\udc9b","HELICOPTER":"\ud83d\ude81","HERB":"\ud83c\udf3f","HIGH_BRIGHTNESS":"\ud83d\udd06","HIGHVOLTAGE":"\u26a1","HIT":"\ud83c\udfaf","HONEY":"\ud83c\udf6f","HOT":"\ud83c\udf36","HOURGLASS":"\u23f3","HOUSE":"\ud83c\udfe0","HUGGINGFACE":"\ud83e\udd17","HUNDRED":"\ud83d\udcaf","HUSHED":"\ud83d\ude2f","ID":"\ud83c\udd94","INBOX":"\ud83d\udce5","INDEX":"\ud83d\uddc2","JOY":"\ud83d\ude02","KEY":"\ud83d\udd11","KISS":"\ud83d\ude18","KISS2":"\ud83d\ude17","KISS3":"\ud83d\ude19","KISS4":"\ud83d\ude1a","KISSINGCAT":"\ud83d\ude3d","KNIFE":"\ud83d\udd2a","LABEL":"\ud83c\udff7","LADYBIRD":"\ud83d\udc1e","LANDING":"\ud83d\udeec","LAPTOP":"\ud83d\udcbb","LEFTARROW":"\u2b05","LEMON":"\ud83c\udf4b","LIGHTNINGCLOUD":"\ud83c\udf29","LINK":"\ud83d\udd17","LITTER":"\ud83d\udeae","LOCK":"\ud83d\udd12","LOLLIPOP":"\ud83c\udf6d","LOUDSPEAKER":"\ud83d\udce2","LOW_BRIGHTNESS":"\ud83d\udd05","MAD":"\ud83d\ude1c","MAGNIFYING_GLASS":"\ud83d\udd0d","MASK":"\ud83d\ude37","MEDAL":"\ud83c\udf96","MEMO":"\ud83d\udcdd","MIC":"\ud83c\udfa4","MICROSCOPE":"\ud83d\udd2c","MINUS":"\u2796","MOBILE":"\ud83d\udcf1","MONEY":"\ud83d\udcb0","MONEYMOUTH":"\ud83e\udd11","MONKEY":"\ud83d\udc35","MOUSE":"\ud83d\udc2d","MOUSE2":"\ud83d\udc01","MOUTHLESS":"\ud83d\ude36","MOVIE":"\ud83c\udfa5","MUGS":"\ud83c\udf7b","NERD":"\ud83e\udd13","NEUTRAL":"\ud83d\ude10","NEW":"\ud83c\udd95","NOENTRY":"\ud83d\udeab","NOTEBOOK":"\ud83d\udcd4","NOTEPAD":"\ud83d\uddd2","NUTANDBOLT":"\ud83d\udd29","O":"\u2b55","OFFICE":"\ud83c\udfe2","OK":"\ud83c\udd97","OKHAND":"\ud83d\udc4c","OLDKEY":"\ud83d\udddd","OPENLOCK":"\ud83d\udd13","OPENMOUTH":"\ud83d\ude2e","OUTBOX":"\ud83d\udce4","PACKAGE":"\ud83d\udce6","PAGE":"\ud83d\udcc4","PAINTBRUSH":"\ud83d\udd8c","PALETTE":"\ud83c\udfa8","PANDA":"\ud83d\udc3c","PASSPORT":"\ud83d\udec2","PAWS":"\ud83d\udc3e","PEN":"\ud83d\udd8a","PEN2":"\ud83d\udd8b","PENSIVE":"\ud83d\ude14","PERFORMING":"\ud83c\udfad","PHONE":"\ud83d\udcde","PILL":"\ud83d\udc8a","PING":"\u2757","PLATE":"\ud83c\udf7d","PLUG":"\ud83d\udd0c","PLUS":"\u2795","POLICE":"\ud83d\ude93","POLICELIGHT":"\ud83d\udea8","POSTOFFICE":"\ud83c\udfe4","POUND":"\ud83d\udcb7","POUTING":"\ud83d\ude21","POUTINGCAT":"\ud83d\ude3e","PRESENT":"\ud83c\udf81","PRINTER":"\ud83d\udda8","PROJECTOR":"\ud83d\udcfd","PUSHPIN":"\ud83d\udccc","QUESTION":"\u2753","RABBIT":"\ud83d\udc30","RADIOACTIVE":"\u2622","RADIOBUTTON":"\ud83d\udd18","RAINCLOUD":"\ud83c\udf27","RAT":"\ud83d\udc00","RECYCLE":"\u267b","REGISTERED":"\u00ae","RELIEVED":"\ud83d\ude0c","ROBOT":"\ud83e\udd16","ROCKET":"\ud83d\ude80","ROLLING":"\ud83d\ude44","ROOSTER":"\ud83d\udc13","RULER":"\ud83d\udccf","SATELLITE":"\ud83d\udef0","SAVE":"\ud83d\udcbe","SCHOOL":"\ud83c\udfeb","SCISSORS":"\u2702","SCREAMING":"\ud83d\ude31","SCROLL":"\ud83d\udcdc","SEAT":"\ud83d\udcba","SEEDLING":"\ud83c\udf31","SEENOEVIL":"\ud83d\ude48","SHIELD":"\ud83d\udee1","SHIP":"\ud83d\udea2","SHOCKED":"\ud83d\ude32","SHOWER":"\ud83d\udebf","SLEEPING":"\ud83d\ude34","SLEEPY":"\ud83d\ude2a","SLIDER":"\ud83c\udf9a","SLOT":"\ud83c\udfb0","SMILE":"\ud83d\ude42","SMILING":"\ud83d\ude03","SMILINGCLOSEDEYES":"\ud83d\ude06","SMILINGEYES":"\ud83d\ude04","SMILINGSWEAT":"\ud83d\ude05","SMIRK":"\ud83d\ude0f","SNAIL":"\ud83d\udc0c","SNAKE":"\ud83d\udc0d","SOCCER":"\u26bd","SOS":"\ud83c\udd98","SPEAKER":"\ud83d\udd08","SPEAKEROFF":"\ud83d\udd07","SPEAKNOEVIL":"\ud83d\ude4a","SPIDER":"\ud83d\udd77","SPIDERWEB":"\ud83d\udd78","STAR":"\u2b50","STOP":"\u26d4","STOPWATCH":"\u23f1","SULK":"\ud83d\ude26","SUNFLOWER":"\ud83c\udf3b","SUNGLASSES":"\ud83d\udd76","SYRINGE":"\ud83d\udc89","TAKEOFF":"\ud83d\udeeb","TAXI":"\ud83d\ude95","TELESCOPE":"\ud83d\udd2d","TEMPORATURE":"\ud83e\udd12","TENNIS":"\ud83c\udfbe","THERMOMETER":"\ud83c\udf21","THINKING":"\ud83e\udd14","THUNDERCLOUD":"\u26c8","TICKBOX":"\u2705","TICKET":"\ud83c\udf9f","TIRED":"\ud83d\ude2b","TOILET":"\ud83d\udebd","TOMATO":"\ud83c\udf45","TONGUE":"\ud83d\ude1b","TOOLS":"\ud83d\udee0","TORCH":"\ud83d\udd26","TORNADO":"\ud83c\udf2a","TOUNG2":"\ud83d\ude1d","TRADEMARK":"\u2122","TRAFFICLIGHT":"\ud83d\udea6","TRASH":"\ud83d\uddd1","TREE":"\ud83c\udf32","TRIANGLE_LEFT":"\u25c0","TRIANGLE_RIGHT":"\u25b6","TRIANGLEDOWN":"\ud83d\udd3b","TRIANGLEUP":"\ud83d\udd3a","TRIANGULARFLAG":"\ud83d\udea9","TROPHY":"\ud83c\udfc6","TRUCK":"\ud83d\ude9a","TRUMPET":"\ud83c\udfba","TURKEY":"\ud83e\udd83","TURTLE":"\ud83d\udc22","UMBRELLA":"\u26f1","UNAMUSED":"\ud83d\ude12","UPARROW":"\u2b06","UPSIDEDOWN":"\ud83d\ude43","WARNING":"\u26a0","WATCH":"\u231a","WAVING":"\ud83d\udc4b","WEARY":"\ud83d\ude29","WEARYCAT":"\ud83d\ude40","WHITEFLAG":"\ud83c\udff3","WINEGLASS":"\ud83c\udf77","WINK":"\ud83d\ude09","WORRIED":"\ud83d\ude1f","WRENCH":"\ud83d\udd27","X":"\u274c","YEN":"\ud83d\udcb4","ZIPPERFACE":"\ud83e\udd10","UNDEFINED":"","":""};statuses={F:'FATAL',B:'BUG',C:'CRITICAL',E:'ERROR',W:'WARNING',I:'INFO',IM:'IMPORTANT',D:'DEBUG',L:'LOG',CO:'CONSTANT',FU:'FUNCTION',R:'RETURN',V:'VARIABLE',S:'STACK',RE:'RESULT',ST:'STOPPER',TI:'TIMER',T:'TRACE'};LOG_LEVEL={NONE:7,OFF:7,FATAL:6,ERROR:5,WARN:4,INFO:3,UNDEFINED:2,'':2,DEFAULT:2,DEBUG:2,TRACE:1,ON:0,ALL:0,};LOG_STATUS={OFF:LOG_LEVEL.OFF,NONE:LOG_LEVEL.OFF,NO:LOG_LEVEL.OFF,NOPE:LOG_LEVEL.OFF,FALSE:LOG_LEVEL.OFF,FATAL:LOG_LEVEL.FATAL,BUG:LOG_LEVEL.ERROR,CRITICAL:LOG_LEVEL.ERROR,ERROR:LOG_LEVEL.ERROR,WARNING:LOG_LEVEL.WARN,INFO:LOG_LEVEL.INFO,IMPORTANT:LOG_LEVEL.INFO,DEBUG:LOG_LEVEL.DEBUG,LOG:LOG_LEVEL.DEBUG,STACK:LOG_LEVEL.DEBUG,CONSTANT:LOG_LEVEL.DEBUG,FUNCTION:LOG_LEVEL.DEBUG,VARIABLE:LOG_LEVEL.DEBUG,RETURN:LOG_LEVEL.DEBUG,RESULT:LOG_LEVEL.TRACE,STOPPER:LOG_LEVEL.TRACE,TIMER:LOG_LEVEL.TRACE,TRACE:LOG_LEVEL.TRACE,ALL:LOG_LEVEL.ALL,YES:LOG_LEVEL.ALL,YEP:LOG_LEVEL.ALL,TRUE:LOG_LEVEL.ALL};var logFile,logFolder;var LOG=function(message,status,icon){if(LOG.level!==LOG_LEVEL.OFF&&(LOG.write||LOG.store)&&LOG.arguments.length)return LOG.addMessage(message,status,icon);};LOG.logDecodeLevel=function(level){if(level==~~level)return Math.abs(level);var lev;level+='';level=level.toUpperCase();if(level in statuses){level=statuses[level];}lev=LOG_LEVEL[level];if(lev!==undefined)return lev;lev=LOG_STATUS[level];if(lev!==undefined)return lev;return LOG_LEVEL.DEFAULT;};LOG.write=write;LOG.store=store;LOG.level=LOG.logDecodeLevel(level);LOG.status=defaultStatus;LOG.addMessage=function(message,status,icon){var date=new Date(),count,bool,logStatus;if(status&&status.constructor.name==='String'){status=status.toUpperCase();status=statuses[status]||status;}else status=LOG.status;logStatus=LOG_STATUS[status]||LOG_STATUS.ALL;if(logStatus<LOG.level)return;date=' \t['+date+' '+date.getMilliseconds()+'ms]';status='['+status+'] ';if(status.length<11)status=(status+'           ').substr(0,11);if(icon){icon=(''+icon).toUpperCase();icon=(icon in icons&&icons[icon])||'';}else{icon='';}if(LOG.count!==~~LOG.count){LOG.count=1;}count=(LOG.count>999)?'['+LOG.count+'] ':('   ['+LOG.count+'] ').slice(-7);message=count+status+icon+(message instanceof Object?message.toSource():message)+date;if(LOG.store){stack.push(message);}if(LOG.write){bool=file&&file.writable&&logFile.writeln(message);if(!bool){file.writable=true;LOG.setFile(logFile);logFile.writeln(message);}}LOG.count++;return true;};var logNewFile=function(file,isCookie,overwrite){file.encoding='UTF-8';file.lineFeed=($.os[0]=='M')?'Macintosh':' Windows';if(isCookie)return file.open(overwrite?'w':'e')&&file;file.writable=LOG.write;logFile=file;logFolder=file.parent;if(continuing){LOG.count=LOG.setCount(file);}return(!LOG.write&&file||(file.open('a')&&file));};LOG.setFile=function(file,isCookie,overwrite){var bool,folder,fileName,suffix,newFileName,f,d,safeFileName;d=new Date();f=$.stack.split("\n")[0].replace(/^\[\(?/,'').replace(/\)?\]$/,'');if(f==~~f){f=$.fileName.replace(/[^\/]+\//g,'');}safeFileName=File.encode((isCookie?'/COOKIE_':'/LOG_')+f.replace(/^\//,'')+'_'+(1900+d.getYear())+(''+d).replace(/...(...)(..).+/,'_$1_$2')+(isCookie?'.txt':'.log'));if(file&&file.constructor.name=='String'){file=(file.match('/'))?new File(file):new File((logFolder||Folder.temp)+'/'+file);}if(file instanceof File){folder=file.parent;bool=folder.exists||folder.create();if(!bool)folder=Folder.temp;fileName=File.decode(file.name);suffix=fileName.match(/\.[^.]+$/);suffix=suffix?suffix[0]:'';fileName='/'+fileName;newFileName=fileName.replace(/\.[^.]+$/,'')+'_'+(+(new Date())+suffix);f=logNewFile(file,isCookie,overwrite);if(f)return f;f=logNewFile(new File(folder+newFileName),isCookie,overwrite);if(f)return f;f=logNewFile(new File(folder+safeFileName),isCookie,overwrite);if(f)return f;if(folder!=Folder.temp){f=logNewFile(new File(Folder.temp+fileName),isCookie,overwrite);if(f)return f;f=logNewFile(new File(Folder.temp+safeFileName),isCookie,overwrite);return f||new File(Folder.temp+safeFileName);}}return LOG.setFile(((logFile&&!isCookie)?new File(logFile):new File(Folder.temp+safeFileName)),isCookie,overwrite );};LOG.setCount=function(file){if(~~file===file){LOG.count=file;return LOG.count;}if(file===undefined){file=logFile;}if(file&&file.constructor===String){file=new File(file);}var logNumbers,contents;if(!file.length||!file.exists){LOG.count=1;return 1;}file.open('r');file.encoding='utf-8';file.seek(10000,2);contents='\n'+file.read();logNumbers=contents.match(/\n{0,3}\[\d+\] \[\w+\]+/g);if(logNumbers){logNumbers=+logNumbers[logNumbers.length-1].match(/\d+/)+1;file.close();LOG.count=logNumbers;return logNumbers;}if(file.length<10001){file.close();LOG.count=1;return 1;}file.seek(10000000,2);contents='\n'+file.read();logNumbers=contents.match(/\n{0,3}\[\d+\] \[\w+\]+/g);if(logNumbers){logNumbers=+logNumbers[logNumbers.length-1].match(/\d+/)+1;file.close();LOG.count=logNumbers;return logNumbers;}file.close();LOG.count=1;return 1;};LOG.setLevel=function(level){LOG.level=LOG.logDecodeLevel(level);return LOG.level;};LOG.setStatus=function(status){status=(''+status).toUpperCase();LOG.status=statuses[status]||status;return LOG.status;};LOG.cookie=function(file,level,overwrite,setLevel){var log,cookie;if(!file){file={file:file};}if(file&&(file.constructor===String||file.constructor===File)){file={file:file};}log=file;if(log.level===undefined){log.level=(level!==undefined)?level:'NONE';}if(log.overwrite===undefined){log.overwrite=(overwrite!==undefined)?overwrite:false;}if(log.setLevel===undefined){log.setLevel=(setLevel!==undefined)?setLevel:true;}setLevel=log.setLevel;overwrite=log.overwrite;level=log.level;file=log.file;file=LOG.setFile(file,true,overwrite);if(overwrite){file.write(level);}else{cookie=file.read();if(cookie.length){level=cookie;}else{file.write(level);}}file.close();if(setLevel){LOG.setLevel(level);}return{path:file,level:level};};LOG.args=function(args,funct,line){if(LOG.level>LOG_STATUS.FUNCTION)return;if(!(args&&(''+args.constructor).replace(/\s+/g,'')==='functionObject(){[nativecode]}'))return;if(!LOG.args.STRIP_COMMENTS){LOG.args.STRIP_COMMENTS=/((\/.*$)|(\/\*[\s\S]*?\*\/))/mg;}if(!LOG.args.ARGUMENT_NAMES){LOG.args.ARGUMENT_NAMES=/([^\s,]+)/g;}if(!LOG.args.OUTER_BRACKETS){LOG.args.OUTER_BRACKETS=/^\((.+)?\)$/;}if(!LOG.args.NEW_SOMETHING){LOG.args.NEW_SOMETHING=/^new \w+\((.+)?\)$/;}var functionString,argumentNames,stackInfo,report,functionName,arg,argsL,n,argName,argValue,argsTotal;if(funct===~~funct){line=funct;}if(!(funct instanceof Function)){funct=args.callee;}if(!(funct instanceof Function))return;functionName=funct.name;functionString=(''+funct).replace(LOG.args.STRIP_COMMENTS,'');argumentNames=functionString.slice(functionString.indexOf('(')+1,functionString.indexOf(')')).match(LOG.args.ARGUMENT_NAMES);argumentNames=argumentNames||[];report=[];report.push('--------------');report.push('Function Data:');report.push('--------------');report.push('Function Name:'+functionName);argsL=args.length;stackInfo=$.stack.split(/[\n\r]/);stackInfo.pop();stackInfo=stackInfo.join('\n                              ');report.push('Call stack:'+stackInfo);if(line){report.push('Function Line around:'+line);}report.push('Arguments Provided:'+argsL);report.push('Named Arguments:'+argumentNames.length);if(argumentNames.length){report.push('Arguments Names:'+argumentNames.join(','));}if(argsL){report.push('----------------');report.push('Argument Values:');report.push('----------------');}argsTotal=Math.max(argsL,argumentNames.length);for(n=0;n<argsTotal;n++){argName=argumentNames[n];arg=args[n];if(n>=argsL){argValue='NO VALUE PROVIDED';}else if(arg===undefined){argValue='undefined';}else if(arg===null){argValue='null';}else{argValue=arg.toSource().replace(LOG.args.OUTER_BRACKETS,'$1').replace(LOG.args.NEW_SOMETHING,'$1');}report.push((argName?argName:'arguments['+n+']')+':'+argValue);}report.push('');report=report.join('\n                  ');LOG(report,'f');return report;};LOG.stack=function(reverse){var st=$.stack.split('\n');st.pop();st.pop();if(reverse){st.reverse();}return LOG(st.join('\n                  '),'s');};LOG.values=function(values){var n,value,map=[];if(!(values instanceof Object||values instanceof Array)){return;}if(!LOG.values.OUTER_BRACKETS){LOG.values.OUTER_BRACKETS=/^\((.+)?\)$/;}if(!LOG.values.NEW_SOMETHING){LOG.values.NEW_SOMETHING=/^new \w+\((.+)?\)$/;}for(n in values){try{value=values[n];if(value===undefined){value='undefined';}else if(value===null){value='null';}else{value=value.toSource().replace(LOG.values.OUTER_BRACKETS,'$1').replace(LOG.values.NEW_SOMETHING,'$1');}}catch(e){value='\uD83D\uDEAB '+e;}map.push(n+':'+value);}if(map.length){map=map.join('\n                  ')+'\n                  ';return LOG(map,'v');}};LOG.reset=function(all){stack.length=0;LOG.count=1;if(all!==false){if(logFile instanceof File){logFile.close();}logFile=LOG.store=LOG.writeToFile=undefined;LOG.write=true;logFolder=Folder.temp;logTime=new Date();logPoint='After Log Reset';}};LOG.stopper=function(message){var newLogTime,t,m,newLogPoint;newLogTime=new Date();newLogPoint=(LOG.count!==undefined)?'LOG#'+LOG.count:'BEFORE LOG#1';LOG.time=t=newLogTime-logTime;if(message===false){return;}message=message||'Stopper start point';t=LOG.prettyTime(t);m=message+'\n                  '+'From '+logPoint+' to '+newLogPoint+' took '+t+' Starting '+logTime+' '+logTime.getMilliseconds()+'ms'+' Ending '+newLogTime+' '+newLogTime.getMilliseconds()+'ms';LOG(m,'st');logPoint=newLogPoint;logTime=newLogTime;return m;};LOG.start=function(message){var t=new Date();times.push([t,(message!==undefined)?message+'':'']);};LOG.stop=function(message){if(!times.length)return;message=(message)?message+' ':'';var nt,startLog,ot,om,td,m;nt=new Date();startLog=times.pop();ot=startLog[0];om=startLog[1];td=nt-ot;if(om.length){om+=' ';}m=om+'STARTED ['+ot+' '+ot.getMilliseconds()+'ms]\n                  '+message+'FINISHED ['+nt+' '+nt.getMilliseconds()+'ms]\n                  TOTAL TIME ['+LOG.prettyTime(td)+']';LOG(m,'ti');return m;};LOG.prettyTime=function(t){var h,m,s,ms;h=Math.floor(t / 3600000);m=Math.floor((t % 3600000)/ 60000);s=Math.floor((t % 60000)/ 1000);ms=t % 1000;t=(!t)?'<1ms':((h)?h+' hours ':'')+((m)?m+' minutes ':'')+((s)?s+' seconds ':'')+((ms&&(h||m||s))?'&':'')+((ms)?ms+'ms':'');return t;};LOG.get=function(){if(!stack.length)return 'THE LOG IS NOT SET TO STORE';var a=fetchLogLines(arguments);return a?'\n'+a.join('\n'):'NO LOGS AVAILABLE';};var fetchLogLines=function(){var args=arguments[0];if(!args.length)return stack;var c,n,l,a=[],ln,start,end,j,sl;l=args.length;sl=stack.length-1;n=0;for(c=0;c<l;c++){ln=args[c];if(~~ln===ln){ln=(0>ln)?sl+ln+1:ln-1;if(ln>=0&&ln<=sl)a[n++]=stack[ln];}else if(ln instanceof Array&&ln.length===2){start=ln[0];end=ln[1];if(!(~~start===start&&~~end===end))continue;start=(0>start)?sl+start+1:start-1;end=(0>end)?sl+end+1:end-1;start=Math.max(Math.min(sl,start),0);end=Math.min(Math.max(end,0),sl);if(start<=end)for(j=start;j<=end;j++)a[n++]=stack[j];else for(j=start;j>=end;j--)a[n++]=stack[j];}}return(n)?a:false;};LOG.file=function(){return logFile;};LOG.openFolder=function(){if(logFolder)return logFolder.execute();};LOG.show=LOG.execute=function(){if(logFile)return logFile.execute();};LOG.close=function(){if(logFile)return logFile.close();};LOG.setFile(file);if(!$.summary.difference){$.summary.difference=function(){return $.summary().replace(/ *([0-9]+)([^ ]+)(\n?)/g,$.summary.updateSnapshot );};}if(!$.summary.updateSnapshot){$.summary.updateSnapshot=function(full,count,name,lf){var snapshot=$.summary.snapshot;count=Number(count);var prev=snapshot[name]?snapshot[name]:0;snapshot[name]=count;var diff=count-prev;if(diff===0)return "";return "     ".substring(String(diff).length)+diff+" "+name+lf;};}if(!$.summary.snapshot){$.summary.snapshot=[];$.summary.difference();}$.gc();$.gc();$.summary.difference();LOG.sumDiff=function(message){$.gc();$.gc();var diff=$.summary.difference();if(diff.length<8){diff=' - NONE -';}if(message===undefined){message='';}message+=diff;return LOG('$.summary.difference():'+message,'v');};return LOG;};

var log = new LogFactory('myLog.log'); // =>; creates the new log factory - put full path where

function getEnv(variable){
    return $.getenv(variable);
}

function fileOpen(path){
    return app.open(new File(path));
}

function createDocument(name, width, height, resolution){
    /** Creates a new blank RGB/8bit document and makes it active.
     *
     * name - document name (also used as initial title in Photoshop UI)
     * width, height - pixel dimensions
     * resolution - dpi
     *
     * Returns the id of the newly created document.
     * */
    var prevUnits = app.preferences.rulerUnits;
    app.preferences.rulerUnits = Units.PIXELS;
    try {
        var doc = app.documents.add(
            width, height, resolution, name,
            NewDocumentMode.RGB, DocumentFill.WHITE
        );
        return doc.id;
    } finally {
        app.preferences.rulerUnits = prevUnits;
    }
}

function getLayerTypeWithName(layerName) {
    var type = 'NA';
    var nameParts = layerName.split('_');
    var namePrefix = nameParts[0];
    namePrefix = namePrefix.toLowerCase();
    switch (namePrefix) {
        case 'guide':
        case 'tl':
        case 'tr':
        case 'bl':
        case 'br':
            type = 'GUIDE';
            break;
        case 'fg':
            type = 'FG';
            break;
        case 'bg':
            type = 'BG';
            break;
        case 'obj':
        default:
            type = 'OBJ';
            break;
    }

    return type;
}

function getLayers() {
    /**
     * Get json representation of list of layers.
     * Much faster this way than in DOM traversal (2s vs 45s on same file)
     *
     * Format of single layer info:
     *      id :    number
     *      name:   string
     *      group:  boolean - true if layer is a group
     *      parents:array - list of ids of parent groups, useful for selection
     *          all children layers from parent layerSet (eg. group)
     *      type:   string - type of layer guessed from its name
     *      visible:boolean - true if visible
     **/
    if (documents.length == 0){
        return '[]';
    }
    var ref1 = new ActionReference();
    ref1.putProperty(charIDToTypeID('Prpr'), charIDToTypeID('NmbL'));
    ref1.putEnumerated(charIDToTypeID('Dcmn'), charIDToTypeID('Ordn'),
                       charIDToTypeID('Trgt'));
    var count = executeActionGet(ref1).getInteger(charIDToTypeID('NmbL'));

    // get all layer names
    var layers = [];
    var layer = {};

    var parents = [];
    for (var i = count; i >= 1; i--) {
      var layer = {};
      var ref2 = new ActionReference();
      ref2.putIndex(charIDToTypeID('Lyr '), i);

      var desc = executeActionGet(ref2);  // Access layer index #i
      var layerSection = typeIDToStringID(desc.getEnumerationValue(
                                          stringIDToTypeID('layerSection')));

      layer.id = desc.getInteger(stringIDToTypeID("layerID"));
      layer.name = desc.getString(stringIDToTypeID("name"));
      layer.color_code = typeIDToStringID(desc.getEnumerationValue(stringIDToTypeID('color')));
      layer.group = false;
      layer.parents = parents.slice();
      layer.type = getLayerTypeWithName(layer.name);
      layer.visible = desc.getBoolean(stringIDToTypeID("visible"));
      var blendMode = desc.getEnumerationValue(stringIDToTypeID("mode"));
      layer.blend_mode = typeIDToStringID(blendMode);
      //log(" name: " + layer.name + " groupId " + layer.groupId +
      //" group " + layer.group);
      if (layerSection == 'layerSectionStart') { // Group start and end
        parents.push(layer.id);
        layer.group = true;
      }
      if (layerSection == 'layerSectionEnd') {
        parents.pop();
        continue;
      }
      layers.push(JSON.stringify(layer));
    }
     try{
        var bck = activeDocument.backgroundLayer;
        layer.id = bck.id;
        layer.name = bck.name;
        layer.group = false;
        layer.parents = [];
        layer.type = 'background';
        layer.visible = bck.visible;
        layer.blend_mode = typeIDToStringID(bck.blendMode);
        layers.push(JSON.stringify(layer));
    }catch(e){
        // do nothing, no background layer
    };
    //log("layers " + layers);
    return '[' + layers + ']';
}

function setVisible(layer_id, visibility){
    /**
     * Sets particular 'layer_id'<int> to 'visibility' if true > show
     **/
    var desc = new ActionDescriptor();
    var ref = new ActionReference();
    ref.putIdentifier(stringIDToTypeID("layer"), layer_id);
    desc.putReference(stringIDToTypeID("null"), ref);

    executeAction(visibility?stringIDToTypeID("show"):stringIDToTypeID("hide"),
                  desc, DialogModes.NO);

}

function setLayersVisibility(visibilityMap) {
    /**
     * Sets visibility for multiple layers in one call.
     * visibilityMap: JSON string of {layer_id: boolean, ...}
     */
    var map = JSON.parse(visibilityMap);
    for (var layerId in map) {
        if (map.hasOwnProperty(layerId)) {
            setVisible(parseInt(layerId), map[layerId]);
        }
    }
}

function getHeadline(){
    /**
     *  Returns headline of current document with metadata
     *
     **/
    if (documents.length == 0){
        return '';
    }
    var headline = app.activeDocument.info.headline;

    return headline;
}

function isSaved(){
    return app.activeDocument.saved;
}

function save(){
    /** Saves active document **/
    return app.activeDocument.save();
}

function getColorProfileName() {
  return app.activeDocument.colorProfileName;
}

function getDocumentSize(){
    /**
     * Returns the size of the current document in pixels.
     *
     * Returns an object with width, height and unit, or null when no
     * document is open.
     **/
    if (documents.length == 0){
        return null;
    }
    var doc = app.activeDocument;
    return {
        width: Number(doc.width.as("px")),
        height: Number(doc.height.as("px")),
        unit: "px"
    };
}

function getDocumentSettings() {
    /**
     * Returns JSON with document settings:
     * resolution (dpi), color mode, bits per channel
     **/
    if (documents.length == 0){
        return '';
    }
    var doc = app.activeDocument;
    var info = {
        resolution: doc.resolution,
        mode: doc.mode.toString(),
        bitsPerChannel: doc.bitsPerChannel.toString()
    };
    return JSON.stringify(info);
}

function setDocumentSettings(resolution, mode, bits) {
    /**
     * Sets document resolution, color mode, and/or bit depth.
     * Pass null for any parameter to skip changing that setting.
     *
     * resolution - target DPI (number)
     * mode - target color mode: RGB, CMYK, GRAYSCALE, LAB, BITMAP, DUOTONE, INDEXEDCOLOR, MULTICHANNEL
     * bits - target bit depth: 8, 16, or 32
     *
     * Returns JSON with success status and any errors.
     * Note: Some conversions may be lossy (e.g., CMYK to RGB, 32 to 16 bits).
     **/
    if (documents.length == 0) {
        return JSON.stringify({success: false, error: "No document open"});
    }

    var doc = app.activeDocument;
    var errors = [];

    // Change resolution (without changing pixels)
    if (resolution !== null && resolution !== undefined) {
        try {
            doc.resizeImage(
              undefined,
              undefined,
              resolution,
              ResampleMethod.NONE
            );
        } catch (e) {
            errors.push("Failed to change resolution: " + e.message);
        }
    }

    // Change color mode
    if (mode !== null && mode !== undefined) {
        try {
            var modeMap = {
                "RGB": ChangeMode.RGB,
                "CMYK": ChangeMode.CMYK,
                "GRAYSCALE": ChangeMode.GRAYSCALE,
                "LAB": ChangeMode.LAB,
                "BITMAP": ChangeMode.BITMAP,
                "INDEXEDCOLOR": ChangeMode.INDEXEDCOLOR,
                "MULTICHANNEL": ChangeMode.MULTICHANNEL
            };
            var targetMode = modeMap[mode.toUpperCase()];
            if (targetMode) {
                doc.changeMode(targetMode);
            } else {
                errors.push("Unknown color mode: " + mode);
            }
        } catch (e) {
            errors.push("Failed to change color mode: " + e.message);
        }
    }

    // Change bit depth
    if (bits !== null && bits !== undefined) {
        try {
            var bitsMap = {
                "8": BitsPerChannelType.EIGHT,
                "16": BitsPerChannelType.SIXTEEN,
                "32": BitsPerChannelType.THIRTYTWO
            };
            var targetBits = bitsMap[String(bits)];
            if (targetBits) {
                doc.bitsPerChannel = targetBits;
            } else {
                errors.push("Unknown bit depth: " + bits);
            }
        } catch (e) {
            errors.push("Failed to change bit depth: " + e.message);
        }
    }

    if (errors.length > 0) {
        return JSON.stringify({success: false, errors: errors});
    }
    return JSON.stringify({success: true});
}

function getLayerBlendMode(layer_id) {
    /**
     * Returns blend mode string for a layer id
     **/
    if (documents.length == 0){
        return '';
    }
    var ref = new ActionReference();
    ref.putIdentifier(stringIDToTypeID("layer"), layer_id);
    var desc = executeActionGet(ref);
    var blendMode = desc.getEnumerationValue(stringIDToTypeID("mode"));
    return typeIDToStringID(blendMode);
}

// A PSD can not be larger than 30000 px on either side. Documents above that
// limit can only be PSB, which is known up front - no error handling needed.
var PSD_MAX_DIMENSION = 30000;

function isSaveCancelled(error){
    // 8007 is what Photoshop raises when the user cancels the save dialog.
    // A cancelled save must be reported, never retried as another format.
    return !!error && Number(error.number) === 8007;
}

function removePartialSave(target, existed_before){
    // A failed PSD save can leave a truncated file behind. Only remove it when
    // it did not exist before: a pre-existing file may still be intact and is
    // not ours to delete.
    if (existed_before || !target.exists) {
        return;
    }
    try {
        target.remove();
    } catch (e) {
        // best effort only, the PSB save below is what matters
    }
}

function saveSmart(output_path, doc, as_copy){
    /***
     * Saves the document as PSD, falling back to PSB when PSD can not hold it.
     *
     * A side above PSD_MAX_DIMENSION is a deterministic switch to PSB. The
     * 2 GB limit can be hit at any resolution and can not be predicted, so
     * there the save itself is the only reliable answer: attempt the PSD and,
     * if it fails, try PSB once. When that also fails the original PSD error
     * is reported - a full disk, a locked file or a missing folder must never
     * turn into a silent format change.
     *
     * Returns the path that was actually written, which differs from
     * 'output_path' when the document had to be saved as PSB.
     **/
    var psb_path = output_path.replace(/\.psd$/i, ".psb");

    var width = Number(doc.width.as("px"));
    var height = Number(doc.height.as("px"));
    if (width > PSD_MAX_DIMENSION || height > PSD_MAX_DIMENSION) {
        return savePSB(psb_path);
    }

    var target = new File(output_path);
    // Remember the previous file so a save that silently wrote nothing is
    // detected instead of accepting a leftover file from an earlier save.
    var existed_before = target.exists;
    var previous_modified = existed_before
        ? target.modified.getTime()
        : null;

    try {
        doc.saveAs(
              target,
              new PhotoshopSaveOptions(),
              as_copy,
              Extension.LOWERCASE
            );
    } catch (e) {
        if (isSaveCancelled(e)) {
            throw e;
        }
        // Photoshop refused the document. Most often that is the 2 GB limit,
        // which can not be checked up front; anything else (permissions, full
        // disk, ...) fails the PSB attempt too and is reported unchanged.
        removePartialSave(target, existed_before);
        try {
            return savePSB(psb_path);
        } catch (psb_error) {
            throw e;
        }
    }

    var written = target.exists
        && (previous_modified === null
            || target.modified.getTime() !== previous_modified);
    if (!written) {
        // Photoshop reported success but no new PSD exists, which is what a
        // document that does not fit the format looks like without an error.
        return savePSB(psb_path);
    }
    return output_path;
}

function saveAs(output_path, ext, as_copy){
    /** Exports scene to various formats
     *
     * Currently implemented: 'jpg', 'png', 'psd', 'tga', 'exr', 'psb', and 'tif'.
     *
     * output_path - escaped file path on local system
     * ext - extension for export
     * as_copy - create copy, do not overwrite
     *
     * */
    var saveName = output_path;
    var saveOptions;

    var doc = app.activeDocument;
    var is_temp_doc = false;

    try {
        if (
          doc.bitsPerChannel === BitsPerChannelType.THIRTYTWO
          && (ext === 'png' || ext === 'jpg' || ext === 'tga')
        ) {
            // Create a temp duplicate of the document that we convert to 8
            // bit to avoid a file save prompt for png/jpg/tga
            doc = doc.duplicate();
            is_temp_doc = true;
            doc.bitsPerChannel = BitsPerChannelType.EIGHT;
        }
        if (ext === 'exr') {
            // EXR save needs a 32 bit document and would otherwise write
            // every layer, hidden ones included, as separate EXR layers.
            // Save a temp duplicate with only the merged visible layers.
            doc = doc.duplicate(doc.name, true);
            is_temp_doc = true;
            doc.bitsPerChannel = BitsPerChannelType.THIRTYTWO;
        }
        if (ext === 'jpg') {
            saveOptions = new JPEGSaveOptions();
            saveOptions.quality = 12;
            saveOptions.embedColorProfile = true;
            saveOptions.formatOptions = FormatOptions.PROGRESSIVE;
            if (saveOptions.formatOptions === FormatOptions.PROGRESSIVE) {
                saveOptions.scans = 5
            }
            saveOptions.matte = MatteType.NONE;
        }
        if (ext === 'png') {
            saveOptions = new PNGSaveOptions();
            saveOptions.interlaced = true;
            saveOptions.transparency = true;
        }
        if (ext === 'tga') {
            saveOptions = new TargaSaveOptions();
            saveOptions.alphaChannels = true;
        }
        if (ext === 'exr') {
            return saveEXR(output_path);
        }
        if (ext === 'psd') {
            return saveSmart(output_path, doc, as_copy);
        }
        if (ext === 'psb') {
            return savePSB(output_path);
        }
        // For TIF/TIFF, ensure saveOptions is properly initialized
        if (ext === 'tif' || ext === 'tiff') {
            saveOptions = new TiffSaveOptions();
            saveOptions.alphaChannels = true;
            saveOptions.transparency = true;
            saveOptions.imageCompression = TIFFEncoding.TIFFLZW;
            saveOptions.layers = false;
        }
        doc.saveAs(new File(saveName), saveOptions, as_copy);
        return saveName;
    }
    finally {
        // Close temporary duplicate doc
        if (is_temp_doc) {
            doc.close(SaveOptions.DONOTSAVECHANGES);
        }
    }

}

/**
 * Duplicate the active document
 * @param {string} newName - The name for the duplicated document.
 * @returns {string} - The ID of the duplicated document.
 */
function duplicateDocument(newName) {
    var newDoc = app.activeDocument.duplicate(newName);
    return newDoc.id;
}

function saveReviewJpg(output_path, max_dimension){
    /***
     * Saves the active document as JPEG, downscaled so that its longest side
     * does not exceed 'max_dimension' pixels.
     *
     * The original document is not modified: a duplicate is resized and
     * saved instead. This keeps review/preview sources below the size limits
     * of downstream tools (e.g. ffmpeg cannot decode images above roughly
     * 268 megapixels).
     *
     * output_path (str)
     * max_dimension (int)
     **/
    var duplicate = app.activeDocument.duplicate();
    try {
        if (duplicate.bitsPerChannel !== BitsPerChannelType.EIGHT) {
            // JPEG stores 8 bits per channel only: 16 and 32 bit documents
            // have to be converted, otherwise Photoshop saves them with a
            // prompt (or refuses for 32 bit).
            duplicate.bitsPerChannel = BitsPerChannelType.EIGHT;
        }
        var width = Number(duplicate.width.as("px"));
        var height = Number(duplicate.height.as("px"));
        var longest = Math.max(width, height);
        if (max_dimension > 0 && longest > max_dimension) {
            var scale = max_dimension / longest;
            duplicate.resizeImage(
                UnitValue(Math.round(width * scale), "px"),
                UnitValue(Math.round(height * scale), "px"),
                null,
                ResampleMethod.BICUBIC
            );
        }
        var saveOptions = new JPEGSaveOptions();
        saveOptions.quality = 12;
        saveOptions.embedColorProfile = true;
        saveOptions.formatOptions = FormatOptions.PROGRESSIVE;
        saveOptions.scans = 5;
        saveOptions.matte = MatteType.NONE;
        return duplicate.saveAs(
            new File(output_path),
            saveOptions,
            true,
            Extension.LOWERCASE
        );
    }
    finally {
        duplicate.close(SaveOptions.DONOTSAVECHANGES);
    }
}

/**
 * Close document with given ID
 * If no ID is provided, close the active document.
 * @param {string} documentId - The ID of the document to close.
 * @throws Will throw an error if the document with the given ID is not found.
 */
function closeDocument(documentId) {
    if (typeof documentId == "undefined") {
        var document = app.activeDocument;
    } else {
        for (var i = 0; i < app.documents.length; i++) {
            if (app.documents[i].id == documentId) {
                var document = app.documents[i];
                break;
            }
        }
        if (typeof document == "undefined") {
            throw new Error("Document with ID " + documentId + " not found.");
        }
    }

    document.close(SaveOptions.DONOTSAVECHANGES);
}

/**
 *  Revert to last saved state of document
 */
function revertToPrevious() {
    var idRvrt = charIDToTypeID("Rvrt");
    executeAction(idRvrt, undefined, DialogModes.NO);
}

function getActiveDocumentName(){
    /**
     *   Returns file name of active document
     * */
    if (documents.length == 0){
        return null;
    }
    return app.activeDocument.name;
}

function getActiveDocumentFullName(){
    /**
     *   Returns file name of active document with file path.
     *   activeDocument.fullName returns path in URI (eg /c/.. instead of c:/)
     * */
    if (documents.length == 0){
        return null;
    }
    try {
        app.activeDocument.fullName;
    }
    catch (e) {
        // Unsaved saved document has no full name
        return null;
    }
    // convert URI path to system path, as PS returns URI format (eg. /c/..
    // instead of c:/)
    var f = new File(app.activeDocument.fullName);
    var path = f.fsName;
    f.close();
    return path;
}

function getDocuments(){
    /**
     *  Returns json list of opened documents with their file path, headline
     *  with metadata and if the document is active.
     * */
    var activeId = documents.length ? app.activeDocument.id : null;
    var output = [];
    for (var i = 0; i < documents.length; i++){
        var doc = documents[i];
        var path = null;
        try {
            path = new File(doc.fullName).fsName;
        } catch (e) {
            // Unsaved document has no full name
        }
        output.push({
            "path": path,
            "headline": doc.info.headline,
            "active": doc.id == activeId
        });
    }
    return JSON.stringify(output);
}

function imprint(payload){
    /**
     *  Sets headline content of current document with metadata. Stores
     *  information about assets created through AYON.
     *  Content accessible in PS through File > File Info
     *
     **/
    app.activeDocument.info.headline = payload;
}

function getSelectedLayers(doc) {
    /**
     * Returns json representation of currently selected layers.
     * Works in three steps - 1) creates new group with selected layers
     *                        2) traverses this group
     *                        3) deletes newly created group, not needed
     * Bit weird, but Adobe..
     **/
    if (doc == null){
        doc = app.activeDocument;
    }

    var selLayers = [];
    _grp = groupSelectedLayers(doc);

    var group = doc.activeLayer;
    var layers = group.layers;

    // // group is fake at this point
    // var itself_name = '';
    // if (layers){
    //     itself_name = layers[0].name;
    // }


    for (var i = 0; i < layers.length; i++) {
        var layer = {};
        layer.id = layers[i].id;
        layer.name = layers[i].name;
        long_names =_get_parents_names(group.parent, layers[i].name);
        var t = layers[i].kind;
        if ((typeof t !== 'undefined') &&
            (layers[i].kind.toString() == 'LayerKind.NORMAL')){
            layer.group = false;
        }else{
            layer.group = true;
        }
        layer.long_name = long_names;

        selLayers.push(layer);
    }

    _undo();

    return JSON.stringify(selLayers);
};

function selectLayers(selectedLayers){
    /**
     *  Selects layers from list of ids
     **/
    selectedLayers = JSON.parse(selectedLayers);
    var layers = new Array();
    var id54 = charIDToTypeID( "slct" );
    var desc12 = new ActionDescriptor();
    var id55 = charIDToTypeID( "null" );
    var ref9 = new ActionReference();

    var existing_layers = JSON.parse(getLayers());
    var existing_ids = [];
    for (var y = 0; y < existing_layers.length; y++){
          existing_ids.push(existing_layers[y]["id"]);
    }
    for (var i = 0; i < selectedLayers.length; i++) {
       // a check to see if the id still exists
       var id = selectedLayers[i];
       if(existing_ids.toString().indexOf(id)>=0){
           layers[i] = charIDToTypeID( "Lyr " );
           ref9.putIdentifier(layers[i], id);
       }
    }
    desc12.putReference( id55, ref9 );
    var id58 = charIDToTypeID( "MkVs" );
    desc12.putBoolean( id58, false );
    executeAction( id54, desc12, DialogModes.NO );
}

function groupSelectedLayers(doc, name) {
    /**
     * Groups selected layers into new group.
     * Returns json representation of Layer for server to consume
     *
     * Args:
     *     doc(activeDocument)
     *     name (str): new name of created group
     **/
    if (doc == null){
        doc = app.activeDocument;
    }

    var desc = new ActionDescriptor();
    var ref = new ActionReference();
    ref.putClass( stringIDToTypeID('layerSection') );
    desc.putReference( charIDToTypeID('null'), ref );
    var lref = new ActionReference();
    lref.putEnumerated( charIDToTypeID('Lyr '), charIDToTypeID('Ordn'),
                        charIDToTypeID('Trgt') );
    desc.putReference( charIDToTypeID('From'), lref);
    executeAction( charIDToTypeID('Mk  '), desc, DialogModes.NO );

    var group = doc.activeLayer;
    if (name){
        // Add special character to highlight group that will be published
        group.name = name;
    }
    var layer = {};
    layer.id = group.id;
    layer.name = name; // keep name clean
    layer.group = true;

    layer.long_name = _get_parents_names(group, name);

    return JSON.stringify(layer);
};

/**
 * Select PS object by id
 * @param {string} id - id of object to select
 * @returns ActionDescriptor used to select the object
 */
function selectObject(id) {
    var ref = new ActionReference();
    ref.putIdentifier(charIDToTypeID("Lyr "), id);
    var desc = new ActionDescriptor();
    desc.putReference(charIDToTypeID("null"), ref);
    executeAction(charIDToTypeID("slct"), desc, DialogModes.NO);
    return desc;
}

/**
 * Delete a layer set and move its layers to the parent layer
 * @param {string} layerSetId - id of the layer set to dissolve
 */
function dissolveLayerSet (layerSetId) {
    var desc = selectObject(layerSetId);
    var layerSet = app.activeDocument.activeLayer;

    // Clone layers list
    var layers = [];
    for (var i = 0; i < layerSet.layers.length; i++) {
        layers.push(layerSet.layers[i]);
    }

     // Move layers to the parent layer at the position of the layer set
    for (var i = 0; i < layers.length; i++) {
        layers[i].move(layerSet, ElementPlacement.PLACEBEFORE);
    }

    // Remove the empty layer set
    executeAction(stringIDToTypeID("delete"), desc, DialogModes.NO);
}

/**
 * Merge all layer sets within an object
 * @param {string} parentSetId - id of the parent layer set to merge
 * If not provided, merges all layer sets in the document
 */
function mergeAllLayerSets(parentSetId) {
    if (typeof parentSetId !== 'undefined') {
        // Layersets within given layerset
        selectObject(parentSetId);
        var layerSets = app.activeDocument.activeLayer.layerSets;
    } else {
        // Use root layerSets
        var layerSets = app.activeDocument.layerSets;
    }

    // Merge all layersets and keep visibility
    for (var i = layerSets.length - 1; i >= 0; i--) {
        if (layerSets[i].layers.length === 0) {
            continue;
        }
        var visibility = layerSets[i].visible;
        newArtLayer = layerSets[i].merge();
        newArtLayer.visible = visibility;
    }
}

function importSmartObject(path, name, link){
    /**
     *  Creates new layer with an image from 'path'
     *
     *      path: absolute path to loaded file
     *      name: sets name of newly created laye
     *
     **/
    var desc1 = new ActionDescriptor();
    desc1.putPath( app.charIDToTypeID("null"), new File(path) );
    link = link || false;
    if (link) {
        desc1.putBoolean( app.charIDToTypeID('Lnkd'), true );
    }

    desc1.putEnumerated(app.charIDToTypeID("FTcs"), app.charIDToTypeID("QCSt"),
                       app.charIDToTypeID("Qcsa"));
    var desc2 = new ActionDescriptor();
    desc2.putUnitDouble(app.charIDToTypeID("Hrzn"),
                        app.charIDToTypeID("#Pxl"), 0.0);
    desc2.putUnitDouble(app.charIDToTypeID("Vrtc"),
                        app.charIDToTypeID("#Pxl"), 0.0);

    desc1.putObject(charIDToTypeID("Ofst"), charIDToTypeID("Ofst"), desc2);
    executeAction(charIDToTypeID("Plc " ), desc1, DialogModes.NO);

    var docRef =  app.activeDocument
    var currentActivelayer = app.activeDocument.activeLayer;
    if (name){
        currentActivelayer.name = name;
    }
    var layer = {}
    layer.id = currentActivelayer.id;
    layer.name = currentActivelayer.name;
    return JSON.stringify(layer);
}

function replaceSmartObjects(layer_id, path, name){
    /**
     *  Updates content of 'layer' with an image from 'path'
     *
     *  'placedLayerReplaceContents' only acts on the active layer, so
     *  'layer_id' is selected first.
     **/
    var selectDesc = new ActionDescriptor();
    var ref = new ActionReference();
    ref.putIdentifier(stringIDToTypeID("layer"), layer_id);
    selectDesc.putReference(stringIDToTypeID("null"), ref);
    selectDesc.putBoolean(stringIDToTypeID("makeVisible"), false);
    executeAction(stringIDToTypeID("select"), selectDesc, DialogModes.NO);

    var desc = new ActionDescriptor();
    desc.putPath(stringIDToTypeID("null"), new File(path));
    desc.putInteger(charIDToTypeID("PgNm"), 1);

    executeAction(stringIDToTypeID('placedLayerReplaceContents'),
                  desc, DialogModes.NO );
    var currentActivelayer = app.activeDocument.activeLayer;
    if (name){
        currentActivelayer.name = name;
    }
}

function createGroup(name){
    /**
     * Creates new group with a 'name'
     * Because of asynchronous nature, only group.id is available
     **/
    group = app.activeDocument.layerSets.add();
    // Add special character to highlight group that will be published
    group.name = name;

    return group.id;  // only id available at this time :|
}

function deleteLayer(layer_id){
    /***
     * Deletes layer by its layer_id
     *
     * layer_id (int)
     **/
    var d = new ActionDescriptor();
    var r = new ActionReference();

    r.putIdentifier(stringIDToTypeID("layer"), layer_id);
    d.putReference(stringIDToTypeID("null"), r);
    executeAction(stringIDToTypeID("delete"), d, DialogModes.NO);
}

function _undo() {
    executeAction(charIDToTypeID("undo", undefined, DialogModes.NO));
};

function saveEXR(savePath) {
/**
 * @description saves EXR using Photoshop EXR Export
 * @param  {string} path    - a full path of exr to save as a string, ex /c/temp/myfile.exr
 * @param  {object} options - if you want to add any options
 *
 * @return nothing
 */
	try {

		var desc1 = new ActionDescriptor();
		var desc2 = new ActionDescriptor();
        desc2.putInteger(charIDToTypeID('BtDp'), 32);
        desc2.putInteger(charIDToTypeID('Cmpr'), 1);
        desc2.putInteger(charIDToTypeID('AChn'), 1);
        desc1.putObject(charIDToTypeID('As  '), charIDToTypeID('EXRf'), desc2);
        desc1.putPath(charIDToTypeID('In  '), new File(savePath));
        executeAction(charIDToTypeID('save'), desc1, DialogModes.NO);
	} catch (e) {
		alert("Error saving EXR file: " + e.message);
		throw e;
	}
}

function savePSB(output_path){
    /***
     * Saves file as .psb to 'output_path'
     *
     * Returns 'output_path' so callers know which file was written.
     *
     * output_path (str)
     **/
    var desc1 = new ActionDescriptor();
    var desc2 = new ActionDescriptor();
    desc2.putBoolean( stringIDToTypeID('maximizeCompatibility'), true );
    desc1.putObject( charIDToTypeID('As  '), charIDToTypeID('Pht8'), desc2 );
    desc1.putPath( charIDToTypeID('In  '), new File(output_path) );
    desc1.putBoolean( charIDToTypeID('LwCs'), true );
    executeAction( charIDToTypeID('save'), desc1, DialogModes.NO );
    return output_path;
}

function close(){
    executeAction(stringIDToTypeID("quit"), undefined, DialogModes.NO );
}

function renameLayer(layer_id, new_name){
    /***
     * Renames 'layer_id' to 'new_name'
     *
     * Via Action (fast)
     *
     * Args:
     *    layer_id(int)
     *    new_name(str)
     *
     * output_path (str)
     **/
    doc = app.activeDocument;
    selectLayers('['+layer_id+']');

    doc.activeLayer.name = new_name;
}

function _get_parents_names(layer, itself_name){
    var long_names = [itself_name];
    while (layer.parent){
        if (layer.typename != "LayerSet"){
            break;
        }
        long_names.push(layer.name);
        layer = layer.parent;
    }
    return long_names;
}

function _get_long_layer_name(layer) {
    /***
     * Return the full path of 'layer', e.g. "GROUP/SUBGROUP/LAYER".
     ***/
    var parts = [layer.name];
    var node = layer.parent;
    while (node && node.typename === "LayerSet") {
        parts.unshift(node.name);
        node = node.parent;
    }
    return parts.join("/");
}

function _isSmartObjectLinkBroken(layer) {
    /***
     * Returns true if 'layer' (a SMARTOBJECT) has a broken or missing link.
     * Handles both CC Libraries assets (linkMissing flag) and local linked
     * files (link.status field).
     *
     * Reads the layer descriptor by ID without touching the active layer:
     * assigning 'activeLayer' forces hidden layers/groups visible.
     *
     * layer - ArtLayer whose kind === LayerKind.SMARTOBJECT
     ***/
    var layerName = "<unknown>";
    try { layerName = _get_long_layer_name(layer); } catch (e) {}
    try {
        var ref = new ActionReference();
        ref.putIdentifier(charIDToTypeID("Lyr "), layer.id);
        var desc = executeActionGet(ref);
        if (!desc.hasKey(stringIDToTypeID("smartObject"))) {
            return false;
        }
        var smObjDesc = desc.getObjectValue(stringIDToTypeID("smartObject"));

        if (smObjDesc.hasKey(stringIDToTypeID("linkMissing"))) {
            if (smObjDesc.getBoolean(stringIDToTypeID("linkMissing"))) {
                return true;
            }
        }

        if (smObjDesc.hasKey(stringIDToTypeID("link"))) {
            var linkDesc = smObjDesc.getObjectValue(stringIDToTypeID("link"));
            if (linkDesc.hasKey(stringIDToTypeID("status"))) {
                var status = linkDesc.getString(stringIDToTypeID("status"));
                if (status === "missing" || status === "unresolved") {
                    return true;
                }
            }
        }
    } catch (e) {
        log("_isSmartObjectLinkBroken failed for '" + layerName + "': " + e, 'E');
    }
    return false;
}

function _collectBrokenSmartObjectLayers(layers, result) {
    /***
     * Recursively walk 'layers', pushing full paths of broken smart object
     * layers into 'result'.
     ***/
    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];
        if (layer.typename === "LayerSet") {
            _collectBrokenSmartObjectLayers(layer.layers, result);
        } else if (layer.kind === LayerKind.SMARTOBJECT) {
            if (_isSmartObjectLinkBroken(layer)) {
                result.push(_get_long_layer_name(layer));
            }
        }
    }
}

function getBrokenSmartObjectLinks() {
    /***
     * Return a JSON array of full layer paths that have broken or missing
     * smart object links (both local files and CC Libraries assets).
     *
     * Returns:
     *    JSON string: array of "GROUP/.../LAYER" path strings
     ***/
    var doc = app.activeDocument;
    var broken = [];
    _collectBrokenSmartObjectLayers(doc.layers, broken);
    return JSON.stringify(broken);
}

function fixBrokenSmartObjectLinks() {
    /***
     * Rasterize every smart object layer with a broken link, then convert it
     * back to a fresh embedded smart object, severing the stale cloud/file
     * reference.  Iterates backwards so layer indices stay stable.
     *
     * Selecting a hidden layer via 'activeLayer' forces it (and every hidden
     * parent group) visible, so the visibility of the whole chain is
     * snapshotted before the repair and restored afterwards.
     *
     * Returns:
     *    JSON string: array of full paths of layers that were repaired
     ***/
    var doc = app.activeDocument;
    var fixed = [];

    function repairLayer(layer) {
        var layerName = _get_long_layer_name(layer);
        var chain = [];
        var node = layer;
        while (node && node.typename !== "Document") {
            chain.push({node: node, visible: node.visible});
            node = node.parent;
        }

        var selected = false;
        var converted = false;
        try {
            doc.activeLayer = layer;
            selected = true;
            layer.rasterize(RasterizeType.ENTIRELAYER);
            executeAction(
                stringIDToTypeID("newPlacedLayer"),
                new ActionDescriptor(),
                DialogModes.NO
            );
            converted = true;
            fixed.push(layerName);
        } catch (e) {
            log("fixBrokenSmartObjectLinks failed for '" + layerName +
                "': " + e, 'E');
        }

        if (selected) {
            if (converted) {
                // 'layer' is stale once re-embedded; the fresh smart object
                // is the active layer.
                try { doc.activeLayer.visible = chain[0].visible; } catch (e) {}
            } else {
                try { layer.visible = chain[0].visible; } catch (e) {}
            }
        }
        for (var k = 1; k < chain.length; k++) {
            try { chain[k].node.visible = chain[k].visible; } catch (e) {}
        }
    }

    function inspectAndFix(layers) {
        for (var i = layers.length - 1; i >= 0; i--) {
            var layer = layers[i];
            if (layer.typename === "LayerSet") {
                inspectAndFix(layer.layers);
            } else if (layer.kind === LayerKind.SMARTOBJECT) {
                if (_isSmartObjectLinkBroken(layer)) {
                    repairLayer(layer);
                }
            }
        }
    }

    inspectAndFix(doc.layers);
    return JSON.stringify(fixed);
}

// triggers when panel is opened, good for debugging
//log(getActiveDocumentName());
// log.show();
// var a = app.activeDocument.activeLayer;
// log(a);
//getSelectedLayers();
// importSmartObject("c:/projects/test.jpg", "a aaNewLayer", true);
// log("dpc");
// replaceSmartObjects(153, "▼Jungle_imageTest_001", "c:/projects/test_project_test_asset_TestTask_v001.png");