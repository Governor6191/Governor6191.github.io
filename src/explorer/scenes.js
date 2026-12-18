// Source panels in the two original figures, in viewBox coordinates.
// Scores are regional, never estimated from the plotted pixels.
// https://github.com/Governor6191/sar-flood-extent/tree/f473514
const benchmark = '/assets/images/test_predictions.png'
const validation = '/assets/images/harvey_validation.png'

function tile(name, y, iou, f1, note) {
  return {
    name,
    image: benchmark,
    size: [1451, 2885],
    layers: { radar: [12, y, 425, 425], reference: [513, y, 425, 425], prediction: [1014, y, 425, 425] },
    iou,
    f1,
    note,
  }
}

export const scenes = [
  tile(
    'India 01',
    97,
    0.69,
    0.81,
    'The main channels line up closely. Look at the thin strips of land between them. The model fills in some of the gaps.',
  ),
  tile(
    'Paraguay',
    567,
    0.68,
    0.81,
    'Both layers trace the central bend. The model misses much of the separate patch of water in the upper right.',
  ),
  tile(
    'Pakistan',
    1037,
    0.2,
    0.33,
    'The dark area at the upper left draws a large prediction. Only two small patches are marked as water, and some nearby pixels lack labels.',
  ),
  tile(
    'India 02',
    1507,
    0.69,
    0.81,
    'The reference traces a narrow channel along the top edge. Almost none of it appears in the prediction. Compare this with the wider channels in India 01.',
  ),
  tile(
    'Bolivia',
    1977,
    0.65,
    0.79,
    'Look along the diagonal edge. A thin ribbon of predicted water follows the edge of the radar image. The reference shows no corresponding stream.',
  ),
  tile(
    'Sri Lanka',
    2448,
    0.89,
    0.94,
    'Despite a high regional score, the model misses several narrow stretches of water near the lower edge of this scene.',
  ),
  {
    name: 'Houston',
    image: validation,
    size: [1677, 1374],
    layers: {
      radar: [15, 41, 813, 624],
      reference: [15, 736, 813, 624],
      prediction: [850, 41, 813, 624],
      agreement: [850, 736, 813, 624],
    },
    iou: 0.12,
    f1: 0.22,
    note: 'The model detects a large body of water on the right. Switch to Agreement to see how removing permanent water changes the comparison with the Copernicus EMS flood map.',
  },
]
