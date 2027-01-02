'use strict';

function isPrime(n) {
  if(n<2)return false;
  for(let i=2;i*i<=n;i++)if(n%i===0)return false;
  return true;
}
function largestPrime(n) {
  let last=1;
  for(let i=2;i*i<=n;i++){
    while(n%i===0){last=i;n/=i}
  }
  return n>1?n:last;
}
function reverseDigits(n) {
  return Number(String(n).split('').reverse().join(''));
}
function sharedFactor(a,b) {
  while(b)[a,b]=[b,a%b];
  return a>1;
}

// The array order also identifies towers in saved games and keyboard shortcuts.
// Only the Dart can hit every number. A specialist waits for a match.
const towers=[
  {name:'Dart', map:1, price:30, range:55, interval:.33, color:'#ffaf38',
    ray:'dart', mark:'−1', example:'8 → 7',
    icon:'M-7 -1 L7 -7 1 7 -1 1Z',
    match:()=>true, apply:n=>n-1,
    rule:'Quick shots take away one point. Can finish a monster at one.'},
  {name:'Frost', map:1, price:45, range:61, interval:.82, color:'#45ddff',
    ray:'ice', mark:'÷2', example:'18 → 9',
    icon:'M-1 -7H1V-2L6 -5 7 -3 2 0 7 3 6 5 1 2V7H-1V2L-6 5 -7 3 -2 0 -7 -3 -6 -5 -1 -2Z',
    match:n=>n%2===0, apply:n=>n/2, slow:true,
    rule:'Halves even numbers and slows the monster.'},
  {name:'Burst', map:1, price:55, range:65, interval:1, color:'#ef86ff',
    ray:'orb', mark:'÷3', example:'18 → 6',
    icon:'M0 -7L2 -3 7 -4 4 0 7 4 2 3 0 7 -2 3 -7 4 -4 0 -7 -4 -2 -3Z',
    match:n=>n%3===0, apply:n=>n/3,
    rule:'Divides a single multiple of three by three.'},
  {name:'Prime', map:4, price:45, range:64, interval:.72, color:'#ff7788',
    ray:'laser', mark:'−7', example:'17 → 10',
    icon:'M-8 -2 L-4 -6 H4 L8 -2 0 7Z M-4 -2 L0 3 4 -2Z',
    match:isPrime, apply:n=>Math.max(0,n-7),
    rule:'Takes seven points off prime numbers, like 11 or 17.'},
  {name:'Fifth', map:7, price:50, range:68, interval:.86, color:'#a5eb5e',
    ray:'star', mark:'÷5', example:'35 → 7',
    icon:'M0 -7L7 -2 4 6H-4L-7 -2Z M0 -4L4 -1 2 3H-2L-4 -1Z',
    match:n=>n%5===0, apply:n=>n/5,
    rule:'Divides numbers ending in zero or five by five.'},
  {name:'Root', map:10, price:45, range:78, interval:.8, color:'#60edbd',
    ray:'vine', mark:'√', example:'25 → 5',
    icon:'M-1 7V1Q-7 1 -7 -5Q-2 -5 0 -1Q1 -7 7 -7Q7 0 1 1V7Z',
    match:n=>n>1&&Number.isInteger(Math.sqrt(n)), apply:Math.sqrt,
    rule:'Takes the square root of perfect squares above one.'},
  {name:'Mirror', map:14, price:55, range:68, interval:1, color:'#ada2ff',
    ray:'twin', mark:'⇄', example:'31 → 13',
    icon:'M-7 -1V-4H1V-7L7 -3 1 1V-1Z M7 1V4H-1V7L-7 3 -1 -1V1Z',
    match:n=>reverseDigits(n)<n, apply:reverseDigits,
    rule:'Reverses digits only when the number gets smaller.'},
  {name:'Modulo', map:18, price:90, range:62, interval:3.5, color:'#ff96c5',
    ray:'rings', mark:'mod 7', example:'45 → 3   ·   42 → 0',
    icon:'M0 -7 A7 7 0 1 0 7 0 H0Z M2 -7 A7 7 0 0 1 7 -2 H2Z',
    match:n=>n>=7, apply:n=>n%7,
    rule:'For numbers at least seven, leaves the remainder after division by seven. Slow to recharge.'},
  {name:'Chain', map:23, price:65, range:62, interval:1.1, color:'#ffe351',
    ray:'lightning', mark:'−3', example:'12 and 18 → 9 and 15',
    icon:'M1 -7H6L2 -1H6L-3 7 -1 1H-6Z',
    chain:true,
    rule:'Lightning can hit up to three monsters for three points each. Each hop needs a shared factor larger than one.'},
  {name:'Factorizer', map:27, price:95, range:64, interval:2.2, color:'#69b6ff',
    ray:'blades', mark:'÷p', example:'21 → 3   ·   13 → 1',
    icon:'M-7 -5H1L7 1 1 7H-7L-1 1Z M-4 -3H0L4 1 0 5H-4L0 1Z',
    match:n=>n>1, apply:n=>n/largestPrime(n),
    rule:'Divides by p, the largest prime factor. Any prime becomes a 1.'}
];
for(const tower of towers)tower.symbol=new Path2D(tower.icon);

