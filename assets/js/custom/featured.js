import PageManager from "../theme/page-manager";
export default class ProductConfigurator extends PageManager {
  constructor(context) {
    super(context);
    console.log("context", context);
    this.accesstoken = context.credential;
  }
  onReady() {
    this.getVariants();
  }

  getVariants() {
    console.log("Access token:", this.accesstoken);

    fetch("/graphql", {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.accesstoken}`,
        },
        body: JSON.stringify({
            query: `
            query {
                site {
                    featuredProducts {
                        edges {
                            node {
                                name
                                options {
                                    edges {
                                        node {
                                            displayName
                                            values {
                                                edges {
                                                    node {
                                                        label
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            `,
        }),
    })
        .then((response) => response.json())
        .then((data) => {
            const variants = data.data.site.featuredProducts.edges.map((edge) => ({
                name: edge.node.name,
                colors: edge.node.options.edges
                    .filter((optionEdge) => optionEdge.node.displayName === "Color")
                    .flatMap((optionEdge) =>
                        optionEdge.node.values.edges.map((valueEdge) => valueEdge.node.label)
                    ),
            }));

            console.log("Color Variants:", variants);

            variants.forEach((variant) => {
                const cardBody = document.querySelector(
                    `.card-body[data-product-name="${variant.name}"]`
                );
                if (cardBody) {
                    const colorContainer = cardBody.querySelector('.color-swatches-container');
                    if (colorContainer) {
                        // Clear any placeholder swatches
                        colorContainer.innerHTML = '';
                        
                        variant.colors.forEach((color) => {
                            const swatch = document.createElement('span');
                            swatch.classList.add('color-swatch');
                            swatch.style.backgroundColor = color.toLowerCase();
                            swatch.title = color;
                            swatch.setAttribute('data-color-name', color);
                            colorContainer.appendChild(swatch);
                        });
                    }
                }
            });
            
            
        })
        .catch((error) => {
            console.error("Error fetching variants:", error);
        });
}

  
}
