export function Seite({ n, name }: { n: number; name: string }) {
  return (
    <Liste>
      <Titel>
        <Trans>
          Platine <Fett>Kapitel</Fett>
        </Trans>
      </Titel>
      <Titel>&nbsp;&hellip;</Titel>
      <Titel>{t`Platine`}</Titel>
      <Titel>{_(msg`Platine`)}</Titel>
      <Titel>
        {n} / 7 · {`${n}/${name}`}
      </Titel>
      <Titel>{n > 0 && <Symbol name="haken" />}</Titel>
      <Titel>{liste.map((x) => <Zeile key={x} art="chip" />)}</Titel>
    </Liste>
  );
}
