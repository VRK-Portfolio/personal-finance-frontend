import { Button, Input, Label } from '@heroui/react'
import { Link } from 'react-router'

function Home() {
  return (
    <>
      <h1>Hello, Personal Audit!</h1>
      <div className="flex">
        <Label htmlFor="id">ID</Label>
        <Input id="id" placeholder="Enter something" />
      </div>
      <Button onPress={() => console.log("Button pressed")}>Click Me</Button>
      <Link to="/login">Login</Link>
    </>
  )
}

export default Home
