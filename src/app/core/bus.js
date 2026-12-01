// Шина событий: движок сообщает интерфейсу, что изменилось, но не трогает DOM сам.
const bus=(()=>{const handlers={};return {on(type,fn){(handlers[type]??=[]).push(fn);return ()=>{handlers[type]=handlers[type].filter(h=>h!==fn)}},emit(type,data){for(const fn of handlers[type]||[])fn(data)}}})();
const notify=(text,problem=false)=>bus.emit('message',{text,problem});