/** Minimal Ruby Marshal 4.8 reader: strings become JS strings, hashes become Maps, objects keep `@` keys. */
export function readMarshal(buffer) {
  let position = 2
  const symbols = []
  const objects = []

  function readInt() {
    const first = buffer.readInt8(position++)
    if (first === 0) return 0
    if (first > 4) return first - 5
    if (first < -4) return first + 5
    const size = Math.abs(first)
    let value = first > 0 ? 0 : -1
    for (let index = 0; index < size; index++) {
      const shift = 8 * index
      value = (value & ~(0xff << shift)) | (buffer[position++] << shift)
    }
    return value
  }

  function readBytes() {
    const length = readInt()
    position += length
    return buffer.subarray(position - length, position)
  }

  function readPairs(target) {
    const count = readInt()
    for (let index = 0; index < count; index++) {
      const key = readValue()
      target.set(key, readValue())
    }
    return target
  }

  function remember(value) {
    objects.push(value)
    return value
  }

  function readObject() {
    readValue()
    const object = remember({})
    const count = readInt()
    for (let index = 0; index < count; index++) {
      const key = readValue()
      object[key] = readValue()
    }
    return object
  }

  function readArray() {
    const array = remember([])
    const count = readInt()
    for (let index = 0; index < count; index++) array.push(readValue())
    return array
  }

  function readWithInstanceVariables() {
    const value = readValue()
    readPairs(new Map())
    return value
  }

  function readBignum() {
    const negative = buffer[position++] === 45
    const length = readInt() * 2
    let value = 0
    for (let index = 0; index < length; index++) value += buffer[position++] * 256 ** index
    return remember(negative ? -value : value)
  }

  function readSymbol() {
    const symbol = readBytes().toString('utf8')
    symbols.push(symbol)
    return symbol
  }

  function readUserDefined() {
    readValue()
    return remember(readBytes())
  }

  function readHashWithDefault() {
    const hash = readPairs(remember(new Map()))
    readValue()
    return hash
  }

  function readValue() {
    const type = String.fromCharCode(buffer[position++])
    switch (type) {
      case '0':
        return null
      case 'T':
        return true
      case 'F':
        return false
      case 'i':
        return readInt()
      case ':':
        return readSymbol()
      case ';':
        return symbols[readInt()]
      case '@':
        return objects[readInt()]
      case '"':
        return remember(readBytes().toString('utf8'))
      case 'I':
        return readWithInstanceVariables()
      case '[':
        return readArray()
      case '{':
        return readPairs(remember(new Map()))
      case '}':
        return readHashWithDefault()
      case 'o':
        return readObject()
      case 'u':
        return readUserDefined()
      case 'f':
        return remember(Number.parseFloat(readBytes().toString('latin1')))
      case 'l':
        return readBignum()
      default:
        throw new Error(`Unsupported Marshal type "${type}" at byte ${position}`)
    }
  }

  if (buffer[0] !== 4 || buffer[1] !== 8) throw new Error('Not a Ruby Marshal 4.8 file')
  return readValue()
}
