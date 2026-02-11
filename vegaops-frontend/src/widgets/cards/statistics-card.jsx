import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Typography,
} from "@material-tailwind/react";
import PropTypes from "prop-types";

export function StatisticsCard({ color, icon, title, value, footer }) {
  return (
    <Card className="border-0 shadow-none bg-transparent">
      <CardBody className="p-0 flex flex-col items-center text-center">
        <Typography variant="small" className="font-medium text-blue-gray-400 uppercase tracking-wider mb-2">
          {title}
        </Typography>
        <div className="flex items-center gap-2 mb-1">
          <div className={`p-2 rounded-full bg-${color}-50 text-${color}-500`}>
            {icon}
          </div>
          <Typography variant="h3" color="blue-gray" className="font-bold">
            {value}
          </Typography>
        </div>
        {footer && (
          <div className="mt-1">
            {footer}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

StatisticsCard.defaultProps = {
  color: "blue",
  footer: null,
};

StatisticsCard.propTypes = {
  color: PropTypes.oneOf([
    "white",
    "blue-gray",
    "gray",
    "brown",
    "deep-orange",
    "orange",
    "amber",
    "yellow",
    "lime",
    "light-green",
    "green",
    "teal",
    "cyan",
    "light-blue",
    "blue",
    "indigo",
    "deep-purple",
    "purple",
    "pink",
    "red",
  ]),
  icon: PropTypes.node.isRequired,
  title: PropTypes.node.isRequired,
  value: PropTypes.node.isRequired,
  footer: PropTypes.node,
};

StatisticsCard.displayName = "/src/widgets/cards/statistics-card.jsx";

export default StatisticsCard;
