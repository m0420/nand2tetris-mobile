import { Code } from "./code";
import { Rollfeld } from "./rollfeld";

const skript = "tick, output, tock, output;\n".repeat(40);

export const zustaende = [
  {
    id: "lang",
    darstellung: (
      <Rollfeld>
        <Code>{skript}</Code>
      </Rollfeld>
    ),
  },
];
