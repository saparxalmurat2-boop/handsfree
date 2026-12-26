# 30 day plan for YouTube

One Short every day. Every video has the same form: the question, the code, 3 seconds to guess, the answer, and a short explanation.

- I ran every code with Python, so the answers are real.
- I tested every idea with the video tool, and all of them work. The videos are 12 to 17 seconds long without a voice, and at most 20 seconds with a voice.
- **Trap** is the wrong answer that I expect from many viewers. A good trap makes people write comments.
- Days 1 to 13 are ready. If you start on 26 December, day 7 is 1 January and day 30 is 24 January. If you start on another day, still post day 7 on 1 January.

## For every upload

**Title:** take it from the plan below.

**Description:**

```text
Bu kod nima chiqaradi? Javobingizni izohlarda yozing!
Har kuni bitta Python savoli.
#python #dasturlash #shorts
```

**First comment** (pin it): `Siz nima deb oʻyladingiz?`

**Time:** the same time every day, for example 13:00. After two weeks, look in YouTube Studio when your viewers are online, and change the time if you need to.

**Playlists:** one for each part.

| Days | Part | Name of the playlist |
|---|---|---|
| 1 to 6 | Lists and dictionaries | Python: Roʻyxatlar va lugʻatlar |
| 7 to 12 | Numbers | Python: Sonlar |
| 13 to 18 | Text | Python: Matnlar |
| 19 to 24 | Conditions and loops | Python: Shartlar va sikllar |
| 25 to 30 | Functions and traps | Python: Funksiyalar va tuzoqlar |

## Part 1: Lists and dictionaries

### Day 1: Take a part of a list (slicing)

**Ready:** `lessons/slicing.yaml`

**Title:** nums[1:4] nechta son oladi?

```python
nums = [10, 20, 30, 40, 50]
print(nums[1:4])
```

**Python prints:** `[20, 30, 40]` · **Trap:** `[20, 30, 40, 50]`

**Why:** Indeksi bir boʻlgan sondan boshlanadi, indeksi toʻrt boʻlgani esa kirmaydi.

### Day 2: Add an item to a list

**Ready:** `lessons/append.yaml`

**Title:** append roʻyxatda nimani oʻzgartiradi?

```python
nums = [10, 20, 30]
nums.append(40)
print(len(nums))
```

**Python prints:** `4` · **Trap:** `3`

**Why:** append qirqni roʻyxat oxiriga qoʻshadi. len sonlarni sanaydi: endi ular toʻrtta.

### Day 3: Add up numbers with a loop

**Ready:** `lessons/for_loop.yaml`

**Title:** for sikli 5, 10, 20 ni qanday qoʻshadi?

```python
total = 0
for n in [5, 10, 20]:
    total = total + n
print(total)
```

**Python prints:** `35` · **Trap:** `20`

**Why:** Sikl har safar bitta sonni oladi va uni totalga qoʻshadi.

### Day 4: Change a value in a dictionary

**Ready:** `lessons/dictionary.yaml`

**Title:** Bitta kalitga yangi qiymat yozsak-chi?

```python
ages = {"Ali": 20, "Vali": 25}
ages["Ali"] = 21
print(ages["Ali"])
```

**Python prints:** `21` · **Trap:** `20`

**Why:** Ikkinchi qator yigirma oʻrniga yigirma bir yozadi. Shuning uchun Ali kaliti yigirma birni beradi.

### Day 5: The last item of a list

**Ready:** `lessons/last_item.yaml`

**Title:** nums[-1] xato beradimi?

```python
nums = [10, 20, 30, 40]
print(nums[-1])
```

**Python prints:** `40` · **Trap:** Error

**Why:** Minus bir oxirgi elementni beradi.

### Day 6: `remove` deletes only the first match

**Ready:** `lessons/remove.yaml`

**Title:** remove(5) nechta 5 ni oʻchiradi?

```python
nums = [5, 7, 5]
nums.remove(5)
print(nums)
```

**Python prints:** `[7, 5]` · **Trap:** `[7]`

**Why:** remove faqat birinchi beshni oʻchiradi.

## Part 2: Numbers

### Day 7: `+=` adds to the old value (New Year special)

**Ready:** `lessons/new_year.yaml`

**Title:** Yangi yilni Python bilan kutib olamiz!

```python
year = 2026
year += 1
print("Yangi yil:", year)
```

**Python prints:** `Yangi yil: 2027` · **Trap:** `2026`

**Why:** Ikkinchi qator unga bir qoʻshadi. Yangi yilingiz bilan!

### Day 8: Multiply first, then add

**Ready:** `lessons/order.yaml`

**Title:** 2 + 3 * 4 necha boʻladi?

```python
print(2 + 3 * 4)
```

**Python prints:** `14` · **Trap:** `20`

**Why:** Avval koʻpaytirish: uch karra toʻrt, oʻn ikki. Keyin ikkini qoʻshamiz: oʻn toʻrt.

### Day 9: `/` always gives a number with a point

**Ready:** `lessons/division.yaml`

**Title:** 10 / 2 = 5 emasmi?

```python
print(10 / 2)
```

**Python prints:** `5.0` · **Trap:** `5`

**Why:** Bu boʻlish har doim nuqtali son beradi. Butun son uchun ikkita chiziq yozing.

### Day 10: `//` and `%`: share and what is left

**Ready:** `lessons/apples.yaml`

**Title:** 7 ta olma, 2 kishi: // va % nima qiladi?

```python
apples = 7
print(apples // 2, apples % 2)
```

**Python prints:** `3 1` · **Trap:** `3.5`

**Why:** Ikki kishiga uchtadan olma tegadi. Foiz belgisi qoldiqni beradi: bitta olma.

### Day 11: `int` cuts, it does not round

**Ready:** `lessons/int_price.yaml`

**Title:** int(3.9) 4 boʻladimi?

```python
price = 3.9
print(int(price))
```

**Python prints:** `3` · **Trap:** `4`

**Why:** int yaxlitlamaydi, nuqtadan keyingisini olib tashlaydi. Yaxlitlash uchun round ishlating.

### Day 12: The computer cannot keep 0.1 exactly

**Ready:** `lessons/tiny_error.yaml`

**Title:** 0.1 + 0.2 = 0.3 emasmi?!

```python
a = 0.1 + 0.2
print(a == 0.3)
```

**Python prints:** `False` · **Trap:** `True`

**Why:** Kompyuter bu sonlarni aniq saqlay olmaydi. Solishtirishdan oldin round ishlating.

## Part 3: Text

### Day 13: Text and text are joined, not added

**Ready:** `lessons/text_plus.yaml`

**Title:** "5" + "5" = 10 emasmi?

```python
a = "5"
b = "5"
print(a + b)
```

**Python prints:** `55` · **Trap:** `10`

**Why:** Bular matn, shuning uchun yonma-yon ulanadi. Son kerak boʻlsa, int ishlating.

### Day 14: Text times a number repeats the text

**Title:** Python kula oladimi? "ha" * 3

```python
laugh = "ha"
print(laugh * 3)
```

**Python prints:** `hahaha` · **Trap:** Error

**Why:** Matnni uchga koʻpaytirsak, u uch marta takrorlanadi.

### Day 15: A space is a character too

**Title:** "Men Ali" ichida nechta belgi bor?

```python
text = "Men Ali"
print(len(text))
```

**Python prints:** `7` · **Trap:** `6`

**Why:** len hamma belgilarni sanaydi. Harflar oltita, lekin boʻsh joy ham sanaladi.

### Day 16: Write a word backwards

**Title:** Soʻzni 1 qatorda teskari yozish

```python
word = "Python"
print(word[::-1])
```

**Python prints:** `nohtyP` · **Trap:** Error

**Why:** Minus bir qadam soʻzni oxiridan boshiga oʻqiydi.

### Day 17: `upper` gives new text, the old one stays

**Title:** upper() nega ishlamadi?

```python
name = "ali"
name.upper()
print(name)
```

**Python prints:** `ali` · **Trap:** `ALI`

**Why:** upper yangi matn beradi, lekin biz uni saqlamadik. Natijani yana namega yozish kerak.

### Day 18: `count` uses every letter only once

**Title:** "ananas" ichida nechta "ana" bor?

```python
word = "ananas"
print(word.count("ana"))
```

**Python prints:** `1` · **Trap:** `2`

**Why:** count birinchi anani topadi va undan keyin davom etadi. Qolgan harflarda ana yoʻq.

## Part 4: Conditions and loops

### Day 19: Only the first true condition runs

**Title:** 90 ball: Yaxshi yoki Aʼlo?

```python
score = 90
if score > 50:
    print("Yaxshi")
elif score > 80:
    print("Aʼlo")
```

**Python prints:** `Yaxshi` · **Trap:** `Aʼlo`

**Why:** Birinchi shart toʻgʻri, shuning uchun yaxshi chiqadi. Keyingi shart endi tekshirilmaydi.

### Day 20: Any text that is not empty is `True`

**Title:** bool("False"): True yoki False?

```python
answer = "False"
print(bool(answer))
```

**Python prints:** `True` · **Trap:** `False`

**Why:** Matn boʻsh boʻlmasa, u har doim True beradi. Faqat boʻsh matn False beradi.

### Day 21: `range(5)` stops before 5

**Title:** range(5) ichida 5 bormi?

```python
print(list(range(5)))
```

**Python prints:** `[0, 1, 2, 3, 4]` · **Trap:** `[1, 2, 3, 4, 5]`

**Why:** Beshta son bor, lekin beshning oʻzi yoʻq.

### Day 22: When a `while` loop stops

**Title:** while qachon toʻxtaydi?

```python
n = 10
while n > 3:
    n = n - 3
print(n)
```

**Python prints:** `1` · **Trap:** `4`

**Why:** n uchdan katta boʻlsa, sikl yana uch ayiradi.

### Day 23: `break` ends the loop

**Title:** breakdan keyin n nechaga teng?

```python
for n in [4, 7, 10]:
    if n > 5:
        break
print(n)
```

**Python prints:** `7` · **Trap:** `10`

**Why:** Yetti beshdan katta, shuning uchun break siklni toʻxtatadi.

### Day 24: A loop in one line (list comprehension)

**Title:** Siklni 1 qatorda yozish mumkinmi?

```python
nums = [1, 2, 3]
print([n * 2 for n in nums])
```

**Python prints:** `[2, 4, 6]` · **Trap:** `[1, 2, 3, 1, 2, 3]`

**Why:** Bir qatorli sikl har bir sonni ikkiga koʻpaytiradi.

## Part 5: Functions and traps

### Day 25: A function without `return` gives `None`

**Title:** return yozilmasa, nima boʻladi?

```python
def add(a, b):
    a + b

print(add(2, 3))
```

**Python prints:** `None` · **Trap:** `5`

**Why:** Funksiya beshni hisobladi, lekin qaytarmadi. return yozsangiz, besh chiqadi.

### Day 26: The `x` in a function is another `x`

**Title:** Funksiya x ni oʻzgartira oladimi?

```python
x = 5

def change():
    x = 10

change()
print(x)
```

**Python prints:** `5` · **Trap:** `10`

**Why:** Funksiya ichidagi x boshqa oʻzgaruvchi. Tashqi x esa oʻzgarmaydi.

### Day 27: `try` and `except` catch an error

**Title:** 5 / 0: dastur toʻxtab qoladimi?

```python
a = 0
try:
    print(5 / a)
except ZeroDivisionError:
    print("Nolga boʻlinmaydi!")
```

**Python prints:** `Nolga boʻlinmaydi!` · **Trap:** The program stops

**Why:** Nolga boʻlish xato beradi. except xatoni ushlaydi va dastur toʻxtamaydi.

### Day 28: `sort` changes the list and gives `None`

**Title:** sort() natijasi qayerga ketdi?

```python
nums = [3, 1, 2]
result = nums.sort()
print(result)
```

**Python prints:** `None` · **Trap:** `[1, 2, 3]`

**Why:** sort roʻyxatning oʻzini tartiblaydi. Natija sifatida esa None beradi.

### Day 29: `b = a` does not make a copy

**Title:** b = a — bu nusxami?

```python
a = [1, 2, 3]
b = a
b.append(4)
print(a)
```

**Python prints:** `[1, 2, 3, 4]` · **Trap:** `[1, 2, 3]`

**Why:** b nusxa emas, u a ning oʻzi. Shuning uchun a ham oʻzgaradi.

### Day 30: Final test: slicing, loop and `+=` together

**Title:** Yakuniy test: 30 kundan keyin yecha olasizmi?

```python
nums = [5, 10, 15, 20]
total = 0
for n in nums[1:3]:
    total += n
print(total)
```

**Python prints:** `25` · **Trap:** `45`

**Why:** Kesma faqat oʻn va oʻn beshni oladi. Sikl ularni qoʻshadi: yigirma besh.

## Spare ideas

Use one of these if you do not like an idea above.

### Spare: `set` removes repeated items

**Title:** set takrorlangan sonlarni nima qiladi?

```python
nums = [1, 2, 2, 3]
print(len(set(nums)))
```

**Python prints:** `3` · **Trap:** `4`

**Why:** set takrorlangan sonni olib tashlaydi.

### Spare: Swap two variables in one line

**Title:** a va b ni 1 qatorda almashtirish

```python
a = 1
b = 2
a, b = b, a
print(a, b)
```

**Python prints:** `2 1` · **Trap:** `2 2`

**Why:** a eski b ni oladi. b esa bir vaqtda eski a ni oladi.

### Spare: The same key twice: the last one wins

**Title:** Bitta kalitni 2 marta yozsak-chi?

```python
ages = {"Ali": 20, "Ali": 30}
print(ages["Ali"])
```

**Python prints:** `30` · **Trap:** `20`

**Why:** Bir xil kalit faqat bitta boʻladi. Shuning uchun oxirgi qiymat qoladi.

### Spare: Text is compared letter by letter

**Title:** Qaysi katta: "10" yoki "9"?

```python
print("10" > "9")
```

**Python prints:** `False` · **Trap:** `True`

**Why:** Matnlar birinchi belgidan boshlab solishtiriladi. Qoʻshtirnoqsiz yozsangiz, sonlar solishtiriladi.
